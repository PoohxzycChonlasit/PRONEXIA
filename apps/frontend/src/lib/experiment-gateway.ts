import { randomUUID } from "node:crypto";
import {
  ApiErrorSchema,
  ExperimentRecordSchema,
  HistoryResponseSchema,
  SaveRequestSchema,
  saveIntentMatchesRecord,
} from "@pronexia/contracts";
import { NextRequest, NextResponse } from "next/server";
import { resolveFrontendGatewayConfig } from "./gateway-config";

const MAX_BODY_BYTES = 128 * 1024;
const MAX_UPSTREAM_BYTES = 256 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function apiError(code: string, message: string, requestId: string = randomUUID()) {
  return ApiErrorSchema.parse({ error: { code, message, requestId } });
}

export function apiErrorResponse(status: number, code: string, message: string, requestId?: string) {
  return NextResponse.json(apiError(code, message, requestId), { status, headers: { "cache-control": "no-store" } });
}

function isAllowed(request: NextRequest, method: "GET" | "POST" | "DELETE", origin: URL) {
  if (request.headers.get("host") !== origin.host) return false;
  const requestOrigin = request.headers.get("origin");
  if (method === "POST" || method === "DELETE") return requestOrigin === origin.origin;
  return requestOrigin === null || requestOrigin === origin.origin;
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

function safeUpstreamError(status: number, payload: unknown, method: "GET" | "POST" | "DELETE", body?: unknown) {
  const parsed = ApiErrorSchema.safeParse(payload);
  if (!parsed.success) return apiErrorResponse(502, "UPSTREAM_INVALID_RESPONSE", "The report service returned an invalid response.");
  const intent = method === "POST" ? SaveRequestSchema.safeParse(body) : null;
  if (status === 409 && parsed.data.error.code === "REVIEWED_RESULT_MISMATCH") {
    if (!intent?.success || parsed.data.error.requestId !== intent.data.saveRequestId) {
      return apiErrorResponse(502, "UPSTREAM_INVALID_RESPONSE", "The report service returned an invalid response.");
    }
    return apiErrorResponse(
      409,
      "REVIEWED_RESULT_MISMATCH",
      "ผลที่แสดงไม่ตรงกับผลคำนวณจากระบบ กรุณาคำนวณใหม่ก่อนบันทึกรายงาน",
      intent.data.saveRequestId,
    );
  }
  const message = status === 404 ? "ไม่พบรายงานที่ร้องขอ"
    : status === 409 ? "คำขอขัดแย้งกับรายการเดิม"
      : status === 400 ? "ข้อมูลคำขอไม่ถูกต้อง"
        : "ไม่สามารถดำเนินการกับรายงานได้";
  return apiErrorResponse(status, "REPORT_REQUEST_FAILED", message, parsed.data.error.requestId);
}

export async function proxyExperimentRequest(request: NextRequest, routeSuffix: string, method: "GET" | "POST" | "DELETE", body?: unknown) {
  const config = resolveFrontendGatewayConfig();
  if (!config) return apiErrorResponse(500, "GATEWAY_MISCONFIGURED", "The report gateway configuration is invalid.");
  if (!isAllowed(request, method, config.appOrigin)) return apiErrorResponse(403, "INVALID_ORIGIN", "คำขอนี้มาจากต้นทางที่ไม่ได้รับอนุญาต");

  try {
    const upstream = await fetch(`${config.backendOrigin}/api/v1/experiments${routeSuffix}`, {
      method,
      headers: { "content-type": "application/json", "x-pronexia-internal-secret": config.internalApiSecret },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (upstream.status === 204 && method === "DELETE") return new NextResponse(null, { status: 204, headers: { "cache-control": "no-store" } });
    if (!upstream.ok) {
      let errorPayload: unknown;
      try { errorPayload = await readJsonLimited(upstream, MAX_UPSTREAM_BYTES); } catch { return apiErrorResponse(502, "UPSTREAM_INVALID_RESPONSE", "The report service returned an invalid response."); }
      return safeUpstreamError(upstream.status, errorPayload, method, body);
    }
    if ((method === "POST" && upstream.status !== 200 && upstream.status !== 201) || (method === "GET" && upstream.status !== 200)) {
      return apiErrorResponse(502, "UPSTREAM_INVALID_RESPONSE", "The report service returned an unexpected status.");
    }

    let payload: unknown;
    try {
      payload = await readJsonLimited(upstream, MAX_UPSTREAM_BYTES);
    } catch {
      return apiErrorResponse(502, "UPSTREAM_INVALID_RESPONSE", "The report service returned an invalid response.");
    }

    const history = method === "GET" && routeSuffix.startsWith("?");
    let valid = false;
    if (history) {
      valid = HistoryResponseSchema.safeParse(payload).success;
    } else {
      const record = ExperimentRecordSchema.safeParse(payload);
      if (record.success && method === "POST") {
        const intent = SaveRequestSchema.safeParse(body);
        valid = intent.success && saveIntentMatchesRecord(intent.data, record.data);
      } else if (record.success && method === "GET") {
        const recordId = routeSuffix.slice(1);
        valid = UUID.test(recordId) && record.data.id === recordId;
      }
    }
    if (!valid) return apiErrorResponse(502, "UPSTREAM_INVALID_RESPONSE", "The report service returned an invalid response.");
    return NextResponse.json(payload, { status: upstream.status, headers: { "cache-control": "no-store" } });
  } catch {
    return apiErrorResponse(503, "BACKEND_UNAVAILABLE", "บริการรายงานยังไม่พร้อมใช้งาน");
  }
}

export async function readBoundedJson(request: NextRequest): Promise<{ body: unknown } | { response: NextResponse }> {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") return { response: apiErrorResponse(415, "UNSUPPORTED_MEDIA_TYPE", "ส่งข้อมูลในรูปแบบ JSON เท่านั้น") };
  const lengthHeader = request.headers.get("content-length");
  if (lengthHeader && /^\d+$/.test(lengthHeader) && Number(lengthHeader) > MAX_BODY_BYTES) return { response: apiErrorResponse(413, "PAYLOAD_TOO_LARGE", "ข้อมูลมีขนาดเกินกำหนด") };
  if (!request.body) return { response: apiErrorResponse(400, "INVALID_JSON", "ไม่พบข้อมูล JSON") };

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
        return { response: apiErrorResponse(413, "PAYLOAD_TOO_LARGE", "ข้อมูลมีขนาดเกินกำหนด") };
      }
      chunks.push(value);
    }
  } catch {
    return { response: apiErrorResponse(400, "INVALID_JSON", "อ่านข้อมูล JSON ไม่สำเร็จ") };
  } finally {
    reader.releaseLock();
  }

  try {
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    return { body: JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown };
  } catch {
    return { response: apiErrorResponse(400, "INVALID_JSON", "ข้อมูล JSON ไม่ถูกต้อง") };
  }
}
