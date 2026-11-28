import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { EvaluateRequestSchema } from "@pronexia/contracts";

function getGatewayConfig() {
  const appOrigin = process.env.APP_ORIGIN?.trim() || "http://127.0.0.1:3000";
  const backendUrl = process.env.BACKEND_URL?.trim() || "http://127.0.0.1:3001";
  const internalSecret = process.env.INTERNAL_API_SECRET?.trim() || "";
  return { appOrigin, backendUrl, internalSecret };
}

export async function POST(request: NextRequest) {
  const requestId = randomUUID();
  const { appOrigin, backendUrl, internalSecret } = getGatewayConfig();

  const origin = request.headers.get("origin");
  if (origin !== null && origin !== appOrigin) {
    return NextResponse.json(
      { error: { code: "INVALID_ORIGIN", message: "Cross-origin requests are not allowed", requestId } },
      { status: 403 },
    );
  }

  if (!internalSecret || internalSecret === "replace_with_a_random_server_only_secret") {
    return NextResponse.json(
      { error: { code: "GATEWAY_MISCONFIGURED", message: "Server gateway credential is not configured", requestId } },
      { status: 500 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Request body must be valid JSON", requestId } },
      { status: 400 },
    );
  }

  const parsed = EvaluateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid evaluation request",
          requestId,
          details: parsed.error.issues.slice(0, 10).map((issue) => ({
            field: issue.path.join(".") || "body",
            reason: issue.message.slice(0, 120),
          })),
        },
      },
      { status: 400 },
    );
  }

  try {
    const upstream = await fetch(`${backendUrl}/api/v1/decisions/evaluate`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-pronexia-internal-secret": internalSecret,
      },
      body: JSON.stringify(parsed.data),
      cache: "no-store",
    });

    const data = await upstream.json();
    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "BACKEND_UNAVAILABLE",
          message: "Financial evaluation backend is currently unavailable",
          requestId: parsed.data.requestId,
        },
      },
      { status: 503 },
    );
  }
}
