import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { ApiErrorSchema, EvaluationEnvelopeSchema } from "@pronexia/contracts";
import { proxyEvaluationRequest } from "./evaluation-gateway";

const origin = "http://127.0.0.1:3000";
const requestId = "123e4567-e89b-42d3-a456-426614174000";
const input = {
  analysisType: "FEASIBILITY" as const,
  context: {
    currency: "THB" as const,
    taxBasis: "EX_VAT" as const,
    horizonDays: 30,
    productLabel: null,
    source: "MANUAL" as const,
    quantityEvidence: "ASSUMPTION" as const,
  },
  unitPriceSatang: "1000",
  unitCostSatang: null,
  availableStock: 10,
  minimumRevenueSatang: null,
  minimumGrossProfitSatang: null,
};
const envelope = {
  requestId,
  modelVersion: "1.0.0",
  schemaVersion: 1,
  inputSnapshot: input,
  resultSnapshot: {
    analysisType: "FEASIBILITY" as const,
    status: "NOT_EVALUATED" as const,
    completeness: "PARTIAL" as const,
    bounds: { kind: "UNKNOWN" as const, minimum: null, maximum: null },
    knownConstraints: [],
    limitations: ["Input incomplete"],
  },
};

function makeRequest(body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest(`${origin}/api/v1/decisions/evaluate`, {
    method: "POST",
    headers: { host: "127.0.0.1:3000", origin, "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("decision evaluation gateway", () => {
  it("accepts only the configured HTTPS authority and still uses the fixed loopback upstream", async () => {
    const httpsOrigin = "https://pronexia.example:8443";
    vi.stubEnv("APP_ORIGIN", httpsOrigin);
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(envelope), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const request = new NextRequest(`${httpsOrigin}/api/v1/decisions/evaluate`, {
      method: "POST",
      headers: {
        host: "pronexia.example:8443",
        origin: httpsOrigin,
        "x-forwarded-host": "attacker.example",
        "x-forwarded-origin": "https://attacker.example",
        "x-pronexia-internal-secret": "caller-controlled-value",
        "content-type": "application/json",
      },
      body: JSON.stringify({ requestId, input }),
    });

    const response = await proxyEvaluationRequest(request);
    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:3001/api/v1/decisions/evaluate");
    expect(new Headers(init.headers).get("x-pronexia-internal-secret")).toBe("test-secret");
    expect(init.redirect).toBe("error");
  });

  it("does not let forwarded headers override a mismatched Host or Origin", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const request = makeRequest({ requestId, input }, {
      host: "attacker.example",
      origin: "https://attacker.example",
      "x-forwarded-host": "127.0.0.1:3000",
      "x-forwarded-origin": origin,
    });

    const response = await proxyEvaluationRequest(request);
    expect(response.status).toBe(403);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("requires the exact Origin and Host before forwarding", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const request = makeRequest({ requestId, input }, { origin: "" });

    const response = await proxyEvaluationRequest(request);
    expect(response.status).toBe(403);
    expect(ApiErrorSchema.safeParse(await response.json()).success).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects a missing Origin before forwarding", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const request = new NextRequest(`${origin}/api/v1/decisions/evaluate`, {
      method: "POST",
      headers: { host: "127.0.0.1:3000", "content-type": "application/json" },
      body: JSON.stringify({ requestId, input }),
    });

    const response = await proxyEvaluationRequest(request);
    expect(response.status).toBe(403);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects a literal null Origin before forwarding", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const request = makeRequest({ requestId, input }, { origin: "null" });

    const response = await proxyEvaluationRequest(request);
    expect(response.status).toBe(403);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON before forwarding", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const request = new NextRequest(`${origin}/api/v1/decisions/evaluate`, {
      method: "POST",
      headers: { host: "127.0.0.1:3000", origin, "content-type": "application/json" },
      body: "{",
    });

    const response = await proxyEvaluationRequest(request);
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("INVALID_JSON");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("fails closed on an unapproved backend URL", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    vi.stubEnv("BACKEND_URL", "https://attacker.example");
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const response = await proxyEvaluationRequest(makeRequest({ requestId, input }));
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("test-secret");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("enforces the request byte cap while streaming", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(128 * 1024));
        controller.enqueue(new Uint8Array(1));
        controller.close();
      },
    });
    const request = new NextRequest(new Request(`${origin}/api/v1/decisions/evaluate`, {
      method: "POST",
      headers: { host: "127.0.0.1:3000", origin, "content-type": "application/json" },
      body: stream,
      duplex: "half",
    } as RequestInit));

    const response = await proxyEvaluationRequest(request);
    expect(response.status).toBe(413);
    expect(ApiErrorSchema.safeParse(await response.json()).success).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("forwards only to the fixed loopback endpoint and accepts a correlated valid envelope", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(envelope), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await proxyEvaluationRequest(makeRequest({ requestId, input }));
    expect(response.status).toBe(200);
    expect(EvaluationEnvelopeSchema.safeParse(await response.json()).success).toBe(true);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:3001/api/v1/decisions/evaluate");
    expect(init.redirect).toBe("error");
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(new Headers(init.headers).get("x-pronexia-internal-secret")).toBe("test-secret");
  });

  it("rejects an envelope whose request correlation does not match", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ ...envelope, requestId: "123e4567-e89b-42d3-a456-426614174001" }), { status: 200 })));

    const response = await proxyEvaluationRequest(makeRequest({ requestId, input }));
    expect(response.status).toBe(502);
    const body = await response.json();
    expect(body.error.requestId).toBe(requestId);
    expect(ApiErrorSchema.safeParse(body).success).toBe(true);
  });

  it("validates upstream errors but returns a sanitized correlated API error", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      error: { code: "DATABASE_FAILURE", message: "private stack details", requestId },
    }), { status: 500 })));

    const response = await proxyEvaluationRequest(makeRequest({ requestId, input }));
    const body = await response.json();
    expect(response.status).toBe(502);
    expect(body.error.requestId).toBe(requestId);
    expect(JSON.stringify(body)).not.toContain("private stack");
    expect(ApiErrorSchema.safeParse(body).success).toBe(true);
  });

  it("does not forward malformed upstream error payloads", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "private failure" }), { status: 500 })));

    const response = await proxyEvaluationRequest(makeRequest({ requestId, input }));
    const body = await response.json();
    expect(response.status).toBe(502);
    expect(body.error.requestId).toBe(requestId);
    expect(JSON.stringify(body)).not.toContain("private failure");
    expect(ApiErrorSchema.safeParse(body).success).toBe(true);
  });

  it("rejects malformed upstream success payloads", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ result: "not an envelope" }), { status: 200 })));

    const response = await proxyEvaluationRequest(makeRequest({ requestId, input }));
    expect(response.status).toBe(502);
    expect(ApiErrorSchema.safeParse(await response.json()).success).toBe(true);
  });

  it.each([
    new Response("{", { status: 200 }),
    new Response(new Uint8Array(256 * 1024 + 1), { status: 200 }),
  ])("rejects malformed or oversized upstream response bodies", async (upstream) => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(upstream));

    const response = await proxyEvaluationRequest(makeRequest({ requestId, input }));
    expect(response.status).toBe(502);
    expect(ApiErrorSchema.safeParse(await response.json()).success).toBe(true);
  });
});
