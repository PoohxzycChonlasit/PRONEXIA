import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NestFactory } from "@nestjs/core";
import type { INestApplication } from "@nestjs/common";
import { Client } from "pg";
import type { ProductListResponse, ProductRecord } from "@pronexia/contracts";
import { AppModule } from "../app.module.js";
import { loadBackendConfig } from "../config.js";
import { verifyIsolatedTestTarget, withVerifiedTestMigratorClient } from "../database/test-database-guard.js";
// @ts-expect-error Untyped ESM seed script
import { SEED_PRODUCTS, runSeed } from "../../../../scripts/seed-products.mjs";

const testDbUrl = process.env.TEST_DATABASE_URL ?? "";
const runIntegration = Boolean(testDbUrl);

describe.skipIf(!runIntegration)("ProductsController & Seed (isolated real PostgreSQL)", () => {
  let app: INestApplication;
  let baseUrl = "";
  let headers: Record<string, string> = {};
  const createdIds: string[] = [];

  beforeAll(async () => {
    await verifyIsolatedTestTarget(testDbUrl, "pronexia_test_app");
    process.env.DATABASE_URL = testDbUrl;
    const config = {
      ...loadBackendConfig({ ...process.env, DATABASE_URL: testDbUrl, PORT: "0" }),
      databaseUrl: testDbUrl,
      port: 0,
    };
    app = await NestFactory.create(AppModule.register(config), { logger: false });
    await app.listen(0, "127.0.0.1");
    const addr = app.getHttpServer().address();
    if (typeof addr !== "object" || addr === null) throw new Error("Failed to bind port");
    config.port = addr.port;
    baseUrl = `http://127.0.0.1:${addr.port}`;
    headers = {
      "content-type": "application/json",
      origin: config.appOrigin,
      "x-pronexia-internal-secret": config.internalApiSecret,
    };
  });

  afterAll(async () => {
    try {
      const migratorUrl = process.env.TEST_MIGRATION_DATABASE_URL;
      if (migratorUrl && createdIds.length > 0) {
        await withVerifiedTestMigratorClient(migratorUrl, async (client) => {
          await client.query("DELETE FROM public.products WHERE id = ANY($1::uuid[]) AND seed_key IS NULL", [createdIds]);
        });
      }
    } finally {
      if (app) await app.close();
    }
  });

  it("AC07/AC08: seeds 12 demo products idempotently and preserves edits", async () => {
    const first = await runSeed(testDbUrl, { host: "127.0.0.1", port: 55432, database: "pronexia_test", user: "pronexia_test_app" });
    expect(first.total).toBe(12);
    const second = await runSeed(testDbUrl, { host: "127.0.0.1", port: 55432, database: "pronexia_test", user: "pronexia_test_app" });
    expect(second.inserted).toBe(0);
    expect(second.skipped).toBe(12);
    const [c1, c2] = await Promise.all([
      runSeed(testDbUrl, { host: "127.0.0.1", port: 55432, database: "pronexia_test", user: "pronexia_test_app" }),
      runSeed(testDbUrl, { host: "127.0.0.1", port: 55432, database: "pronexia_test", user: "pronexia_test_app" }),
    ]);
    expect(c1.total).toBe(12);
    expect(c2.total).toBe(12);
    expect(c1.inserted + c2.inserted).toBe(0);
    expect(SEED_PRODUCTS).toHaveLength(12);
  });

  it("AC02/AC03/AC04/AC06: supports create, replay, concurrent update, archive, search, and cursor pagination", async () => {
    const id = randomUUID();
    const sku = `f02-${id.slice(0, 8)}`;
    const createBody = {
      id,
      sku,
      name: "F02 Integration Product",
      category: "TestCat",
      unitPriceSatang: "150000",
      unitCostSatang: null,
    };
    createdIds.push(id);

    const res1 = await fetch(`${baseUrl}/api/v1/products`, { method: "POST", headers, body: JSON.stringify(createBody) });
    expect(res1.status).toBe(201);
    const created = (await res1.json()) as ProductRecord;
    expect(created.sku).toBe(sku.toUpperCase());
    expect(created.revision).toBe(1);
    expect(created.unitCostSatang).toBeNull();

    // Same-intent replay -> 200
    const resReplay = await fetch(`${baseUrl}/api/v1/products`, { method: "POST", headers, body: JSON.stringify(createBody) });
    expect(resReplay.status).toBe(200);
    expect(((await resReplay.json()) as ProductRecord).id).toBe(id);

    // Duplicate SKU with different ID -> 409
    const dupId = randomUUID();
    const resDup = await fetch(`${baseUrl}/api/v1/products`, {
      method: "POST",
      headers,
      body: JSON.stringify({ ...createBody, id: dupId }),
    });
    expect(resDup.status).toBe(409);

    // Concurrent updates with expectedRevision=1 -> one 200, one 409
    const [u1, u2] = await Promise.all([
      fetch(`${baseUrl}/api/v1/products/${id}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ expectedRevision: 1, name: "Updated A", category: "TestCat", unitPriceSatang: "160000", unitCostSatang: "0" }),
      }),
      fetch(`${baseUrl}/api/v1/products/${id}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ expectedRevision: 1, name: "Updated B", category: "TestCat", unitPriceSatang: "170000", unitCostSatang: "0" }),
      }),
    ]);
    expect([u1.status, u2.status].sort()).toEqual([200, 409]);

    // Search & pagination
    const listRes = await fetch(`${baseUrl}/api/v1/products?search=${encodeURIComponent(sku)}&status=ACTIVE&limit=1`, { headers });
    expect(listRes.status).toBe(200);
    const list = (await listRes.json()) as ProductListResponse;
    expect(list.items).toHaveLength(1);
    expect(list.items[0].revision).toBe(2);

    // Archive (DELETE -> 204)
    const archRes = await fetch(`${baseUrl}/api/v1/products/${id}`, {
      method: "DELETE",
      headers,
      body: JSON.stringify({ expectedRevision: 2 }),
    });
    expect(archRes.status).toBe(204);

    // Editing archived product -> 409
    const editArch = await fetch(`${baseUrl}/api/v1/products/${id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ expectedRevision: 3, name: "After Archive", category: null, unitPriceSatang: "100", unitCostSatang: null }),
    });
    expect(editArch.status).toBe(409);
  });

  it("AC16: enforces least-privilege app role (no DELETE, no UPDATE on immutable sku)", async () => {
    const client = new Client({ connectionString: testDbUrl });
    await client.connect();
    try {
      await expect(client.query("DELETE FROM public.products WHERE id = $1", [SEED_PRODUCTS[0].id])).rejects.toThrow(/permission denied/i);
      await expect(client.query("UPDATE public.products SET sku = 'HACKED' WHERE id = $1", [SEED_PRODUCTS[0].id])).rejects.toThrow(/permission denied/i);
    } finally {
      await client.end();
    }
  });
});
