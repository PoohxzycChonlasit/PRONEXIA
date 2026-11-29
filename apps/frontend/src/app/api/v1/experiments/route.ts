import { NextRequest } from "next/server";
import { HistoryQuerySchema, SaveRequestSchema } from "@pronexia/contracts";
import { apiErrorResponse, proxyExperimentRequest, readBoundedJson } from "../../../../lib/experiment-gateway";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const parsed = HistoryQuerySchema.safeParse({ limit: params.get("limit") ?? undefined, cursor: params.get("cursor") ?? undefined });
  if (!parsed.success) return apiErrorResponse(400, "VALIDATION_ERROR", "พารามิเตอร์ประวัติไม่ถูกต้อง");
  const query = new URLSearchParams({ limit: String(parsed.data.limit) });
  if (parsed.data.cursor) query.set("cursor", parsed.data.cursor);
  return proxyExperimentRequest(request, `?${query}`, "GET");
}

export async function POST(request: NextRequest) {
  const parsedBody = await readBoundedJson(request);
  if ("response" in parsedBody) return parsedBody.response;
  const parsed = SaveRequestSchema.safeParse(parsedBody.body);
  if (!parsed.success) return apiErrorResponse(400, "VALIDATION_ERROR", "ข้อมูลรายงานไม่ถูกต้อง");
  return proxyExperimentRequest(request, "", "POST", parsed.data);
}
