import { NextRequest } from "next/server";
import { proxyEvaluationRequest } from "../../../../../lib/evaluation-gateway";

export async function POST(request: NextRequest) {
  return proxyEvaluationRequest(request);
}
