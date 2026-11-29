import "reflect-metadata";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NestFactory } from "@nestjs/core";
import type { INestApplication } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { AppModule } from "../app.module.js";
import type { BackendConfig } from "../config.js";

describe("DecisionsController (HTTP + GatewayGuard)", () => {
  let app: INestApplication;
  let baseUrl: string;
  const config: BackendConfig = {
    host: "127.0.0.1",
    port: 0,
    appOrigin: "http://127.0.0.1:3000",
    internalApiSecret: "test-internal-secret-value-123456",
  };

  beforeAll(async () => {
    app = await NestFactory.create(AppModule.register(config), { logger: false });
    await app.listen(0, "127.0.0.1");
    const address = app.getHttpServer().address();
    const port = typeof address === "object" && address !== null ? address.port : 3001;
    config.port = port;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterAll(async () => {
    await app?.close();
  });

  it("rejects direct requests without gateway secret", async () => {
    const res = await fetch(`${baseUrl}/api/v1/decisions/evaluate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    expect(res.status).toBe(401);
  });

  it("rejects requests with invalid Origin header", async () => {
    const res = await fetch(`${baseUrl}/api/v1/decisions/evaluate`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://evil.example",
        "x-pronexia-internal-secret": config.internalApiSecret,
      },
      body: JSON.stringify({}),
    });
    expect(res.status).toBe(403);
  });

  it("evaluates SSD reference case through the real NestJS endpoint", async () => {
    const requestId = randomUUID();
    const res = await fetch(`${baseUrl}/api/v1/decisions/evaluate`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-pronexia-internal-secret": config.internalApiSecret,
      },
      body: JSON.stringify({
        requestId,
        input: {
          analysisType: "ANALYSIS",
          context: {
            currency: "THB",
            taxBasis: "EX_VAT",
            horizonDays: 30,
            productLabel: "SSD 1TB NVMe",
            source: "MANUAL",
            quantityEvidence: "ASSUMPTION",
          },
          unitPriceSatang: "200000",
          unitCostSatang: "130000",
          salesQuantity: 100,
          availableStock: { units: 120, compatible: true },
        },
      }),
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.requestId).toBe(requestId);
    expect(data.resultSnapshot.result.revenueSatang).toBe("20000000");
    expect(data.resultSnapshot.result.cogsSatang).toBe("13000000");
    expect(data.resultSnapshot.result.grossProfitSatang).toBe("7000000");
    expect(data.resultSnapshot.result.grossMargin).toEqual({
      numerator: "7",
      denominator: "20",
    });
  });

  it("returns 400 VALIDATION_ERROR on malformed input", async () => {
    const requestId = randomUUID();
    const res = await fetch(`${baseUrl}/api/v1/decisions/evaluate`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-pronexia-internal-secret": config.internalApiSecret,
      },
      body: JSON.stringify({
        requestId,
        input: { analysisType: "ANALYSIS", productName: "", unitPriceSatang: "abc" },
      }),
    });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error.code).toBe("VALIDATION_ERROR");
    expect(data.error.requestId).toBe(requestId);
  });

  it("does not reflect a malformed attacker-controlled correlation id", async () => {
    const res = await fetch(`${baseUrl}/api/v1/decisions/evaluate`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-pronexia-internal-secret": config.internalApiSecret,
      },
      body: JSON.stringify({ requestId: "not-a-uuid", input: {} }),
    });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error.code).toBe("VALIDATION_ERROR");
    expect(data.error.requestId).not.toBe("not-a-uuid");
    expect(data.error.requestId).toMatch(/^[0-9a-f-]{36}$/i);
  });
});
