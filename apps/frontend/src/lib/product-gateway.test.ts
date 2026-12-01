import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxyProductRequest } from "./product-gateway";

const VALID_PRODUCT = {
  id: "10000000-0000-4000-8000-000000000001",
  sku: "TEE-001",
  name: "Classic Cotton Tee",
  category: "T-Shirts",
  unitPriceSatang: "200000",
  unitCostSatang: "130000",
  source: "DEMO",
  revision: 1,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  archivedAt: null,
};

function makeRequest(url: string, method: string, headers: Record<string, string>) {
  return new NextRequest(url, { method, headers });
}

describe("product-gateway security & contract boundary", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.APP_ORIGIN = "http://127.0.0.1:3000";
    process.env.BACKEND_URL = "http://127.0.0.1:3001";
    process.env.INTERNAL_API_SECRET = "test-secret-0123456789abcdef";
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it("rejects GET with wrong Host header (403)", async () => {
    const req = makeRequest("http://127.0.0.1:3000/api/v1/products", "GET", {
      host: "evil.example:3000",
    });
    const res = await proxyProductRequest(req, "", "GET");
    expect(res.status).toBe(403);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("allows GET with exact Host and omitted Origin", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ items: [VALID_PRODUCT], nextCursor: null }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    const req = makeRequest("http://127.0.0.1:3000/api/v1/products", "GET", {
      host: "127.0.0.1:3000",
    });
    const res = await proxyProductRequest(req, "", "GET");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.items).toHaveLength(1);
  });

  it("rejects POST/PATCH/DELETE when Origin is missing (403)", async () => {
    for (const method of ["POST", "PATCH", "DELETE"] as const) {
      const req = makeRequest("http://127.0.0.1:3000/api/v1/products", method, {
        host: "127.0.0.1:3000",
      });
      const res = await proxyProductRequest(req, "", method, {});
      expect(res.status).toBe(403);
    }
  });

  it("rejects POST when Origin does not match configured APP_ORIGIN (403)", async () => {
    const req = makeRequest("http://127.0.0.1:3000/api/v1/products", "POST", {
      host: "127.0.0.1:3000",
      origin: "http://evil.example",
    });
    const res = await proxyProductRequest(req, "", "POST", { id: VALID_PRODUCT.id });
    expect(res.status).toBe(403);
  });

  it("rejects upstream response when returned product ID does not match requested ID (502)", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ ...VALID_PRODUCT, id: "20000000-0000-4000-8000-000000000002" }), {
        status: 201,
        headers: { "content-type": "application/json" },
      }),
    );
    const req = makeRequest("http://127.0.0.1:3000/api/v1/products", "POST", {
      host: "127.0.0.1:3000",
      origin: "http://127.0.0.1:3000",
    });
    const res = await proxyProductRequest(req, "", "POST", { id: VALID_PRODUCT.id });
    expect(res.status).toBe(502);
  });

  it("D03: passes redirect: 'error' to upstream fetch and rejects oversized streaming response (502)", async () => {
    const oversizedChunk = new Uint8Array(260 * 1024).fill(97);
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(oversizedChunk);
        controller.close();
      },
    });
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(stream, {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    const req = makeRequest("http://127.0.0.1:3000/api/v1/products", "GET", {
      host: "127.0.0.1:3000",
    });
    const res = await proxyProductRequest(req, "", "GET");
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ redirect: "error", cache: "no-store" }),
    );
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.error.code).toBe("UPSTREAM_TOO_LARGE");
  });
});
