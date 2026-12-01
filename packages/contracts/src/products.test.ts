import { describe, expect, it } from "vitest";
import {
  ArchiveProductSchema,
  CreateProductSchema,
  ProductListQuerySchema,
  ProductRecordSchema,
  ProductSkuSchema,
  UpdateProductSchema,
} from "./products.js";

describe("F02 product contracts", () => {
  it("normalizes SKU to uppercase and rejects invalid SKU grammar", () => {
    expect(ProductSkuSchema.parse("  tee-001_a ")).toBe("TEE-001_A");
    expect(ProductSkuSchema.safeParse("").success).toBe(false);
    expect(ProductSkuSchema.safeParse("-TEE-001").success).toBe(false);
    expect(ProductSkuSchema.safeParse("TEE 001").success).toBe(false);
    expect(ProductSkuSchema.safeParse("A".repeat(65)).success).toBe(false);
  });

  it("validates create, update, archive, and record schemas with strict boundaries", () => {
    const validCreate = {
      id: "11111111-1111-4111-8111-111111111111",
      sku: "tee-001",
      name: "Classic Cotton Tee",
      category: "T-Shirts",
      unitPriceSatang: "200000",
      unitCostSatang: null,
    };
    expect(CreateProductSchema.parse(validCreate).sku).toBe("TEE-001");
    expect(CreateProductSchema.safeParse({ ...validCreate, source: "DEMO" }).success).toBe(false);
    expect(CreateProductSchema.safeParse({ ...validCreate, unitPriceSatang: "1000000000001" }).success).toBe(false);
    expect(CreateProductSchema.safeParse({ ...validCreate, name: "   " }).success).toBe(false);

    expect(
      UpdateProductSchema.safeParse({
        expectedRevision: 1,
        name: "Updated Tee",
        category: null,
        unitPriceSatang: "0",
        unitCostSatang: "0",
      }).success,
    ).toBe(true);
    expect(UpdateProductSchema.safeParse({ expectedRevision: 0, name: "X", category: null, unitPriceSatang: "0", unitCostSatang: null }).success).toBe(false);
    expect(ArchiveProductSchema.safeParse({ expectedRevision: 2 }).success).toBe(true);
    expect(
      ProductRecordSchema.safeParse({
        ...validCreate,
        sku: "TEE-001",
        source: "MANUAL",
        revision: 1,
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
        archivedAt: null,
      }).success,
    ).toBe(true);
  });

  it("applies default list query parameters and bounds limit", () => {
    expect(ProductListQuerySchema.parse({})).toEqual({
      status: "ACTIVE",
      sortBy: "updatedAt",
      sortOrder: "desc",
      limit: 20,
    });
    expect(ProductListQuerySchema.safeParse({ limit: 101 }).success).toBe(false);
  });
});
