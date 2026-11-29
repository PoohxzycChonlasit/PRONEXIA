import { NextRequest } from "next/server";
import { apiErrorResponse, proxyExperimentRequest } from "../../../../../lib/experiment-gateway";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type RouteContext = { params: Promise<{ id: string }> };

async function withId(request: NextRequest, context: RouteContext, method: "GET" | "DELETE") {
  const { id } = await context.params;
  if (!UUID.test(id)) return apiErrorResponse(400, "INVALID_ID", "รหัสรายงานไม่ถูกต้อง");
  return proxyExperimentRequest(request, `/${encodeURIComponent(id)}`, method);
}

export function GET(request: NextRequest, context: RouteContext) { return withId(request, context, "GET"); }
export function DELETE(request: NextRequest, context: RouteContext) { return withId(request, context, "DELETE"); }
