import { describe, expect, it, vi } from "vitest";
import { ProductsService } from "./products.service.js";
import type { DatabaseService } from "../database/database.service.js";
import { ApiFault } from "../experiments/api-fault.js";

function makeCursor(payload: Record<string, unknown>): string {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function makeService(mockPrisma: Record<string, unknown>) {
  const db = {
    requireClient: () => ({ product: mockPrisma }),
  } as unknown as DatabaseService;
  return new ProductsService(db);
}

describe("ProductsService hardening (D01-D02)", () => {
  const validId = "11111111-1111-4111-8111-111111111111";

  it("D01: rejects malformed ISO date cursor with 400 INVALID_CURSOR", async () => {
    const service = makeService({ findMany: vi.fn() });
    const badCursor = makeCursor({
      version: 1,
      sortBy: "updatedAt",
      sortOrder: "desc",
      status: "ACTIVE",
      search: "",
      sortValue: "not-a-date",
      id: validId,
    });

    await expect(service.list({ sortBy: "updatedAt", sortOrder: "desc", status: "ACTIVE", cursor: badCursor }))
      .rejects.toMatchObject({ status: 400, response: { error: { code: "INVALID_CURSOR" } } });
  });

  it("D01: rejects malformed integer-string price cursor with 400 INVALID_CURSOR", async () => {
    const service = makeService({ findMany: vi.fn() });
    const badCursor = makeCursor({
      version: 1,
      sortBy: "unitPriceSatang",
      sortOrder: "asc",
      status: "ACTIVE",
      search: "",
      sortValue: "12.34",
      id: validId,
    });

    await expect(service.list({ sortBy: "unitPriceSatang", sortOrder: "asc", status: "ACTIVE", cursor: badCursor }))
      .rejects.toMatchObject({ status: 400, response: { error: { code: "INVALID_CURSOR" } } });
  });

  it("D02: maps qualifying DB availability error (P1001) to 503 DATABASE_UNAVAILABLE", async () => {
    const p1001 = Object.assign(new Error("Can't reach database server"), { code: "P1001" });
    const service = makeService({
      findMany: vi.fn().mockRejectedValue(p1001),
      findUnique: vi.fn().mockRejectedValue(p1001),
    });

    await expect(service.list({ status: "ACTIVE" }))
      .rejects.toMatchObject({ status: 503, response: { error: { code: "DATABASE_UNAVAILABLE" } } });
    await expect(service.getById(validId))
      .rejects.toMatchObject({ status: 503, response: { error: { code: "DATABASE_UNAVAILABLE" } } });
  });

  it("D02: does not convert unexpected programming errors into 503", async () => {
    const bug = new TypeError("unexpected null dereference");
    const service = makeService({
      findUnique: vi.fn().mockRejectedValue(bug),
    });

    await expect(service.getById(validId)).rejects.toBe(bug);
    expect(bug).not.toBeInstanceOf(ApiFault);
  });
});
