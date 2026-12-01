import { describe, expect, it } from "vitest";
import type { ProductRecord } from "@pronexia/contracts";
import { buildProductTransferInput, PRODUCT_TRANSFER_MODES } from "./product-transfer";

const UNKNOWN_COST_PRODUCT: ProductRecord = {
  id: "10000000-0000-4000-8000-000000000099",
  sku: "UNK-001",
  name: "Linen Shirt (Unknown Cost)",
  category: "Shirts",
  unitPriceSatang: "189000",
  unitCostSatang: null,
  source: "MANUAL",
  revision: 1,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  archivedAt: null,
};

describe("buildProductTransferInput (5-mode unknown-cost invariant)", () => {
  it("preserves unitCostSatang === null across all 5 modes without coercing to 0", () => {
    for (const { value: mode } of PRODUCT_TRANSFER_MODES) {
      const input = buildProductTransferInput(UNKNOWN_COST_PRODUCT, mode);
      expect(input.analysisType).toBe(mode);
      expect(input.context.productLabel).toBe(UNKNOWN_COST_PRODUCT.name);
      expect(input.context.source).toBe("MANUAL");

      if (input.analysisType === "ANALYSIS" || input.analysisType === "FEASIBILITY" || input.analysisType === "INVERSE_PRICING") {
        expect(input.unitCostSatang).toBeNull();
      } else if (input.analysisType === "COMPARISON") {
        expect(input.baseline.unitCostSatang).toBeNull();
        expect(input.scenario.unitCostSatang).toBeNull();
      } else if (input.analysisType === "SENSITIVITY") {
        expect(input.baseline.unitCostSatang).toBeNull();
      }
    }
  });
});
