import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { ApiErrorSchema } from "@pronexia/contracts";
import { proxyExperimentRequest, readBoundedJson } from "./experiment-gateway";

const appOrigin = "http://127.0.0.1:3000";
const allowedHeaders = { host: "127.0.0.1:3000", origin: appOrigin };

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("experiment gateway boundaries", () => {
  it("accepts an HTTPS history request with absent Origin but exact Host and fixed upstream", async () => {
    const httpsOrigin = "https://pronexia.example:8443";
    vi.stubEnv("APP_ORIGIN", httpsOrigin);
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ items: [], nextCursor: null }));
    vi.stubGlobal("fetch", fetchMock);
    const request = new NextRequest(`${httpsOrigin}/api/v1/experiments?limit=20`, {
      headers: {
        host: "pronexia.example:8443",
        "x-forwarded-host": "attacker.example",
        "x-pronexia-internal-secret": "caller-controlled-value",
      },
    });

    const response = await proxyExperimentRequest(request, "?limit=20", "GET");
    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:3001/api/v1/experiments?limit=20");
    expect(new Headers(init.headers).get("x-pronexia-internal-secret")).toBe("test-secret");
    expect(init.redirect).toBe("error");
  });

  it("does not let forwarded headers override a mismatched Host or Origin", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const request = new NextRequest(`${appOrigin}/api/v1/experiments`, {
      headers: {
        host: "attacker.example",
        origin: "https://attacker.example",
        "x-forwarded-host": allowedHeaders.host,
        "x-forwarded-origin": appOrigin,
      },
    });

    const response = await proxyExperimentRequest(request, "?limit=20", "GET");
    expect(response.status).toBe(403);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects a literal null Origin on report writes before forwarding", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const request = new NextRequest(`${appOrigin}/api/v1/experiments`, {
      method: "POST",
      headers: { ...allowedHeaders, origin: "null", "content-type": "application/json" },
      body: "{}",
    });

    const response = await proxyExperimentRequest(request, "", "POST", {});
    expect(response.status).toBe(403);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
  it("rejects an unsafe write without the exact Origin before forwarding", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const request = new NextRequest(`${appOrigin}/api/v1/experiments`, {
      method: "POST",
      headers: { host: allowedHeaders.host, "content-type": "application/json" },
      body: "{}",
    });

    const response = await proxyExperimentRequest(request, "", "POST", {});
    expect(response.status).toBe(403);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(ApiErrorSchema.safeParse(await response.json()).success).toBe(true);
  });

  it("fails closed on an unapproved backend URL without forwarding the secret", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    vi.stubEnv("BACKEND_URL", "http://192.0.2.20:3001");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const request = new NextRequest(`${appOrigin}/api/v1/experiments`, { headers: allowedHeaders });

    const response = await proxyExperimentRequest(request, "?limit=20", "GET");
    const payload = await response.json();
    expect(response.status).toBe(500);
    expect(JSON.stringify(payload)).not.toContain("test-secret");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects a streamed body beyond the byte cap without buffering it all", async () => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(128 * 1024));
        controller.enqueue(new Uint8Array(1));
        controller.close();
      },
    });
    const baseRequest = new Request(`${appOrigin}/api/v1/experiments`, {
      method: "POST",
      headers: { ...allowedHeaders, "content-type": "application/json" },
      body,
      duplex: "half",
    } as RequestInit);
    const request = new NextRequest(baseRequest);

    const result = await readBoundedJson(request);
    expect("response" in result).toBe(true);
    if ("response" in result) {
      expect(result.response.status).toBe(413);
      expect(ApiErrorSchema.safeParse(await result.response.json()).success).toBe(true);
    }
  });

  it("rejects malformed request JSON", async () => {
    const request = new NextRequest(`${appOrigin}/api/v1/experiments`, {
      method: "POST",
      headers: { ...allowedHeaders, "content-type": "application/json" },
      body: "{",
    });

    const result = await readBoundedJson(request);
    expect("response" in result).toBe(true);
    if ("response" in result) {
      expect(result.response.status).toBe(400);
      expect((await result.response.json()).error.code).toBe("INVALID_JSON");
    }
  });

  it("validates upstream errors and returns a sanitized API error", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      error: { code: "DATABASE_FAILURE", message: "secret internal stack detail", requestId: "123e4567-e89b-42d3-a456-426614174000" },
    }), { status: 500, headers: { "content-type": "application/json" } })));
    const request = new NextRequest(`${appOrigin}/api/v1/experiments`, { headers: allowedHeaders });

    const response = await proxyExperimentRequest(request, "?limit=20", "GET");
    const payload = await response.json();
    expect(response.status).toBe(500);
    expect(payload.error.message).not.toContain("secret internal");
    expect(ApiErrorSchema.safeParse(payload).success).toBe(true);
  });

  it("rejects a success response that does not match the requested record schema", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ unexpected: "payload" }), {
      status: 200,
      headers: { "content-type": "application/json" },
    })));
    const request = new NextRequest(`${appOrigin}/api/v1/experiments`, { headers: allowedHeaders });
    const recordId = "123e4567-e89b-42d3-a456-426614174000";

    const response = await proxyExperimentRequest(request, `/${recordId}`, "GET");
    expect(response.status).toBe(502);
    expect(ApiErrorSchema.safeParse(await response.json()).success).toBe(true);
  });

  it("accepts only strict report summary pages from the upstream service", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      items: [{
        id: "123e4567-e89b-42d3-a456-426614174000",
        saveRequestId: "123e4567-e89b-42d3-a456-426614174001",
        title: null,
        analysisType: "ANALYSIS",
        modelVersion: "1.0.0",
        schemaVersion: 1,
        createdAt: "2026-11-29T00:00:00.000Z",
      }],
      nextCursor: null,
    }), { status: 200, headers: { "content-type": "application/json" } })));
    const request = new NextRequest(`${appOrigin}/api/v1/experiments?limit=20`, { headers: allowedHeaders });

    const response = await proxyExperimentRequest(request, "?limit=20", "GET");
    expect(response.status).toBe(200);
    expect((await response.json()).items).toHaveLength(1);
  });

  it.each([
    new Response("{", { status: 200 }),
    new Response(new Uint8Array(256 * 1024 + 1), { status: 200 }),
  ])("rejects malformed or oversized upstream report bodies", async (upstream) => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(upstream));
    const request = new NextRequest(`${appOrigin}/api/v1/experiments?limit=20`, { headers: allowedHeaders });

    const response = await proxyExperimentRequest(request, "?limit=20", "GET");
    expect(response.status).toBe(502);
    expect(ApiErrorSchema.safeParse(await response.json()).success).toBe(true);
  });
});

it("rejects a saved record with a matching request ID and the wrong analysis type", async () => {
  vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
  const saveRequestId = "123e4567-e89b-42d3-a456-426614174001";
  const context = { currency: "THB", taxBasis: "EX_VAT", horizonDays: 30, productLabel: null, source: "MANUAL", quantityEvidence: "ASSUMPTION" };
  const inputSnapshot = { analysisType: "ANALYSIS", context, unitPriceSatang: "2000", unitCostSatang: "1000", salesQuantity: 0, availableStock: null };
  const body = {
    saveRequestId, title: null,
    evaluation: {
      requestId: saveRequestId, modelVersion: "1.0.0", schemaVersion: 1, inputSnapshot,
      resultSnapshot: { analysisType: "ANALYSIS", result: {
        unitPriceSatang: "2000", unitCostSatang: "1000", salesQuantity: 0, revenueSatang: "0",
        cogsSatang: "0", grossProfitSatang: "0", grossMargin: null, remainingStock: null,
        completeness: "COMPLETE", unavailable: [],
      } },
    },
  };
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
    id: "123e4567-e89b-42d3-a456-426614174000",
    saveRequestId, title: null, analysisType: "FEASIBILITY", modelVersion: "1.0.0",
    schemaVersion: 1, createdAt: "2026-11-29T00:00:00.000Z",
    inputSnapshot: {
      analysisType: "FEASIBILITY", context, unitPriceSatang: "2000", unitCostSatang: "1000",
      availableStock: 100, minimumRevenueSatang: "2000", minimumGrossProfitSatang: null,
    },
    resultSnapshot: {
      analysisType: "FEASIBILITY", status: "FEASIBLE", completeness: "COMPLETE",
      bounds: { kind: "FINITE", minimum: "1", maximum: "100" }, knownConstraints: [], limitations: [],
    },
  }, { status: 201 })));
  const request = new NextRequest(`${appOrigin}/api/v1/experiments`, { method: "POST", headers: allowedHeaders });
  const response = await proxyExperimentRequest(request, "", "POST", body);
  expect(response.status).toBe(502);
});

describe("report save intent integrity", () => {
  const saveRequestId = "123e4567-e89b-42d3-a456-426614174001";
  const inputSnapshot = {
    analysisType: "ANALYSIS",
    context: { currency: "THB", taxBasis: "EX_VAT", horizonDays: 30, productLabel: null, source: "MANUAL", quantityEvidence: "ASSUMPTION" },
    unitPriceSatang: "2000",
    unitCostSatang: "1000",
    salesQuantity: 0,
    availableStock: null,
  };
  const resultSnapshot = {
    analysisType: "ANALYSIS",
    result: {
      unitPriceSatang: "2000", unitCostSatang: "1000", salesQuantity: 0, revenueSatang: "0",
      cogsSatang: "0", grossProfitSatang: "0", grossMargin: null, remainingStock: null,
      completeness: "COMPLETE", unavailable: [],
    },
  };
  const intent = {
    saveRequestId,
    title: "Gateway synthetic",
    evaluation: {
      requestId: "123e4567-e89b-42d3-a456-426614174002",
      modelVersion: "1.0.0",
      schemaVersion: 1,
      inputSnapshot,
      resultSnapshot,
    },
  };
  const record = {
    id: "123e4567-e89b-42d3-a456-426614174003",
    saveRequestId,
    title: intent.title,
    analysisType: "ANALYSIS",
    modelVersion: "1.0.0",
    schemaVersion: 1,
    inputSnapshot,
    resultSnapshot,
    createdAt: "2026-11-29T00:00:00.000Z",
  };

  function saveRequest() {
    return new NextRequest(appOrigin + "/api/v1/experiments", {
      method: "POST",
      headers: { ...allowedHeaders, "content-type": "application/json" },
      body: JSON.stringify(intent),
    });
  }

  it("returns only a correlated reviewed-result mismatch code for a valid save request", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
      error: { code: "REVIEWED_RESULT_MISMATCH", message: "internal detail", requestId: saveRequestId },
    }, { status: 409 })));

    const response = await proxyExperimentRequest(saveRequest(), "", "POST", intent);
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({
      error: { code: "REVIEWED_RESULT_MISMATCH", requestId: saveRequestId },
    });
  });

  it("treats an uncorrelated reviewed-result mismatch as an invalid upstream response", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
      error: { code: "REVIEWED_RESULT_MISMATCH", message: "internal detail", requestId: "123e4567-e89b-42d3-a456-426614174099" },
    }, { status: 409 })));

    const response = await proxyExperimentRequest(saveRequest(), "", "POST", intent);
    expect(response.status).toBe(502);
    expect((await response.json()).error.code).toBe("UPSTREAM_INVALID_RESPONSE");
  });

  it("keeps mismatched successful snapshots from reaching the browser", async () => {
    vi.stubEnv("INTERNAL_API_SECRET", "test-secret");
    const mismatchedRecord = {
      ...record,
      resultSnapshot: {
        ...resultSnapshot,
        result: { ...resultSnapshot.result, grossProfitSatang: "1" },
      },
    };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(mismatchedRecord, { status: 201 })));

    const response = await proxyExperimentRequest(saveRequest(), "", "POST", intent);
    expect(response.status).toBe(502);
    expect((await response.json()).error.code).toBe("UPSTREAM_INVALID_RESPONSE");
  });
});
