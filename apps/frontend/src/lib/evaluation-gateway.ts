import { randomUUID } from "node:crypto";
import {
  ApiErrorSchema,
  EvaluateRequestSchema,
  EvaluationEnvelopeSchema,
} from "@pronexia/contracts";
import { NextRequest, NextResponse } from "next/server";
import { resolveFrontendGatewayConfig } from "./gateway-config";

const MAX_BODY_BYTES = 128 * 1024;
const MAX_UPSTREAM_BYTES = 256 * 1024;

function apiErrorResponse(status: number, code: string, message: string, requestId: string = randomUUID()) {
  const correlationId = ApiErrorSchema.shape.error.shape.requestId.parse(requestId);
  const payload = ApiErrorSchema.parse({ error: { code, message, requestId: correlationId } });
  return NextResponse.json(payload, { status, headers: { "cache-control": "no-store" } });
}

function isAllowedRequest(request: NextRequest, origin: URL) {
  return request.headers.get("host") === origin.host && request.headers.get("origin") === origin.origin;
}

async function readJsonLimited(response: Response, limit: number): Promise<unknown> {
  const contentLength = response.headers.get("content-length");
  if (contentLength && /^\d+$/.test(contentLength) && Number(contentLength) > limit) throw new Error("BODY_TOO_LARGE");
  if (!response.body) throw new Error("EMPTY_BODY");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel().catch(() => undefined);
        throw new Error("BODY_TOO_LARGE");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown;
}

async function readRequestJson(request: NextRequest): Promise<unknown> {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") throw Object.assign(new Error("UNSUPPORTED_MEDIA_TYPE"), { status: 415 });
  const length = request.headers.get("content-length");
  if (length && /^\d+$/.test(length) && Number(length) > MAX_BODY_BYTES) throw Object.assign(new Error("BODY_TOO_LARGE"), { status: 413 });
  if (!request.body) throw Object.assign(new Error("INVALID_JSON"), { status: 400 });
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => undefined);
        throw Object.assign(new Error("BODY_TOO_LARGE"), { status: 413 });
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof Error && "status" in error) throw error;
    throw Object.assign(new Error("INVALID_JSON"), { status: 400 });
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown;
  } catch {
    throw Object.assign(new Error("INVALID_JSON"), { status: 400 });
  }
}

export async function proxyEvaluationRequest(request: NextRequest) {
  const config = resolveFrontendGatewayConfig();
  if (!config) return apiErrorResponse(500, "GATEWAY_MISCONFIGURED", "The evaluation gateway configuration is invalid.");
  if (!isAllowedRequest(request, config.appOrigin)) return apiErrorResponse(403, "INVALID_ORIGIN", "Cross-origin requests are not allowed.");

  let body: unknown;
  try {
    body = await readRequestJson(request);
  } catch (error) {
    const status = error && typeof error === "object" && "status" in error ? Number(error.status) : 400;
    const code = status === 415 ? "UNSUPPORTED_MEDIA_TYPE" : status === 413 ? "PAYLOAD_TOO_LARGE" : "INVALID_JSON";
    const message = status === 415 ? "Request body must use JSON." : status === 413 ? "Request body exceeds the allowed size." : "Request body must be valid JSON.";
    return apiErrorResponse(status, code, message);
  }

  const parsed = EvaluateRequestSchema.safeParse(body);
  if (!parsed.success) {
    const requestId = body && typeof body === "object" && "requestId" in body && typeof body.requestId === "string"
      ? body.requestId
      : randomUUID();
    const validRequestId = ApiErrorSchema.shape.error.shape.requestId.safeParse(requestId);
    const correlationId = validRequestId.success ? validRequestId.data : randomUUID();
    const payload = ApiErrorSchema.parse({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid evaluation request.",
        requestId: correlationId,
        details: parsed.error.issues.slice(0, 10).map((issue) => ({
          field: issue.path.join(".").slice(0, 100) || "body",
          reason: issue.message.slice(0, 120),
        })),
      },
    });
    return NextResponse.json(payload, { status: 400, headers: { "cache-control": "no-store" } });
  }

  try {
    const upstream = await fetch(`${config.backendOrigin}/api/v1/decisions/evaluate`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-pronexia-internal-secret": config.internalApiSecret },
      body: JSON.stringify(parsed.data),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });

    if (!upstream.ok) {
      let errorBody: unknown;
      try {
        errorBody = await readJsonLimited(upstream, MAX_UPSTREAM_BYTES);
      } catch {
        return apiErrorResponse(502, "UPSTREAM_INVALID_RESPONSE", "The evaluation service returned an invalid response.", parsed.data.requestId);
      }
      if (!ApiErrorSchema.safeParse(errorBody).success) {
        return apiErrorResponse(502, "UPSTREAM_INVALID_RESPONSE", "The evaluation service returned an invalid response.", parsed.data.requestId);
      }
      return apiErrorResponse(
        upstream.status >= 400 && upstream.status < 500 ? upstream.status : 502,
        "EVALUATION_FAILED",
        upstream.status === 400 || upstream.status === 422 ? "The evaluation request could not be processed." : "The evaluation service could not complete this request.",
        parsed.data.requestId,
      );
    }

    if (upstream.status !== 200) return apiErrorResponse(502, "UPSTREAM_INVALID_RESPONSE", "The evaluation service returned an unexpected status.", parsed.data.requestId);
    let responseBody: unknown;
    try {
      responseBody = await readJsonLimited(upstream, MAX_UPSTREAM_BYTES);
    } catch {
      return apiErrorResponse(502, "UPSTREAM_INVALID_RESPONSE", "The evaluation service returned an invalid response.", parsed.data.requestId);
    }
    const envelope = EvaluationEnvelopeSchema.safeParse(responseBody);
    if (
      !envelope.success || envelope.data.requestId !== parsed.data.requestId ||
      envelope.data.inputSnapshot.analysisType !== parsed.data.input.analysisType ||
      envelope.data.resultSnapshot.analysisType !== parsed.data.input.analysisType
    ) {
      return apiErrorResponse(502, "UPSTREAM_INVALID_RESPONSE", "The evaluation service returned an invalid response.", parsed.data.requestId);
    }
    return NextResponse.json(envelope.data, { status: 200, headers: { "cache-control": "no-store" } });
  } catch {
    return apiErrorResponse(503, "BACKEND_UNAVAILABLE", "Financial evaluation service is currently unavailable.", parsed.data.requestId);
  }
}
