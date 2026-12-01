import { NextRequest, NextResponse } from "next/server";
import {
  ApiErrorSchema,
  ProductListResponseSchema,
  ProductRecordSchema,
} from "@pronexia/contracts";
import {
  apiErrorResponse,
  readBoundedJson,
} from "./experiment-gateway";
import {
  BACKEND_ORIGIN,
  isAllowedSameOriginRequest,
  resolveFrontendGatewayConfig,
} from "./gateway-config";

const BACKEND_TIMEOUT_MS = 10_000;
const MAX_UPSTREAM_BYTES = 256 * 1024;

export { apiErrorResponse, readBoundedJson };

async function readUpstreamJsonLimited(response: Response, limit: number): Promise<unknown> {
  const contentLength = response.headers.get("content-length");
  if (contentLength && /^\d+$/.test(contentLength) && Number(contentLength) > limit) {
    throw new Error("BODY_TOO_LARGE");
  }
  if (!response.body) {
    const text = await response.text();
    if (Buffer.byteLength(text, "utf8") > limit) throw new Error("BODY_TOO_LARGE");
    return JSON.parse(text) as unknown;
  }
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

export async function proxyProductRequest(
  request: NextRequest,
  pathSuffix: string,
  method: "GET" | "POST" | "PATCH" | "DELETE",
  body?: unknown,
): Promise<NextResponse> {
  const config = resolveFrontendGatewayConfig();
  if (!config) {
    return apiErrorResponse(500, "GATEWAY_MISCONFIGURED", "การตั้งค่าเกตเวย์คลังสินค้าไม่ถูกต้อง");
  }

  if (!isAllowedSameOriginRequest(request.headers, method, config.appOrigin)) {
    return apiErrorResponse(403, "INVALID_ORIGIN", "คำขอไม่ได้มาจากต้นทางที่อนุญาต");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), BACKEND_TIMEOUT_MS);
  try {
    const upstream = await fetch(`${BACKEND_ORIGIN}/api/v1/products${pathSuffix}`, {
      method,
      headers: {
        "content-type": "application/json",
        origin: config.appOrigin.origin,
        "x-pronexia-internal-secret": config.internalApiSecret,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
    });

    if (upstream.status === 204) {
      return new NextResponse(null, { status: 204, headers: { "cache-control": "no-store" } });
    }

    let json: unknown;
    try {
      json = await readUpstreamJsonLimited(upstream, MAX_UPSTREAM_BYTES);
    } catch (readError) {
      if (readError instanceof Error && readError.message === "BODY_TOO_LARGE") {
        return apiErrorResponse(502, "UPSTREAM_TOO_LARGE", "ข้อมูลตอบกลับจากระบบหลังบ้านมีขนาดเกินกำหนด");
      }
      return apiErrorResponse(502, "INVALID_UPSTREAM_RESPONSE", "ระบบหลังบ้านส่งข้อมูลที่ไม่ถูกต้อง");
    }

    if (!upstream.ok) {
      const parsedError = ApiErrorSchema.safeParse(json);
      if (!parsedError.success) {
        return apiErrorResponse(502, "INVALID_UPSTREAM_RESPONSE", "ระบบหลังบ้านส่งข้อผิดพลาดที่ไม่ตรงตามสัญญา");
      }
      return NextResponse.json(parsedError.data, { status: upstream.status, headers: { "cache-control": "no-store" } });
    }

    const isCollection = pathSuffix === "" || pathSuffix.startsWith("?");
    if (isCollection && method === "GET") {
      const validated = ProductListResponseSchema.safeParse(json);
      if (!validated.success) {
        return apiErrorResponse(502, "INVALID_UPSTREAM_RESPONSE", "ข้อมูลสินค้าจากระบบหลังบ้านไม่ตรงตามสัญญา");
      }
      return NextResponse.json(validated.data, { status: upstream.status, headers: { "cache-control": "no-store" } });
    }

    const validated = ProductRecordSchema.safeParse(json);
    if (!validated.success) {
      return apiErrorResponse(502, "INVALID_UPSTREAM_RESPONSE", "ข้อมูลสินค้าจากระบบหลังบ้านไม่ตรงตามสัญญา");
    }

    if (method === "POST" && typeof body === "object" && body !== null && "id" in body && validated.data.id !== (body as { id?: unknown }).id) {
      return apiErrorResponse(502, "INVALID_UPSTREAM_RESPONSE", "รหัสสินค้าที่ระบบหลังบ้านส่งกลับไม่ตรงกับคำขอ");
    }
    if ((method === "GET" || method === "PATCH") && pathSuffix.startsWith("/")) {
      const expectedId = decodeURIComponent(pathSuffix.slice(1).split("?")[0]);
      if (validated.data.id !== expectedId) {
        return apiErrorResponse(502, "INVALID_UPSTREAM_RESPONSE", "รหัสสินค้าที่ระบบหลังบ้านส่งกลับไม่ตรงกับคำขอ");
      }
    }

    return NextResponse.json(validated.data, { status: upstream.status, headers: { "cache-control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return apiErrorResponse(504, "UPSTREAM_TIMEOUT", "ระบบหลังบ้านตอบสนองช้าเกินกำหนด");
    }
    return apiErrorResponse(503, "SERVICE_UNAVAILABLE", "ไม่สามารถเชื่อมต่อคลังสินค้าได้");
  } finally {
    clearTimeout(timeout);
  }
}
