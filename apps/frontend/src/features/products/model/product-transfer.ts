import type { ProductRecord } from "@pronexia/contracts";
import type { DraftTransferInput } from "../../../components/DraftTransfer";

export type ProductTransferMode =
  | "ANALYSIS"
  | "COMPARISON"
  | "FEASIBILITY"
  | "INVERSE_PRICING"
  | "SENSITIVITY";

export const PRODUCT_TRANSFER_MODES: ReadonlyArray<{ value: ProductTransferMode; label: string }> = [
  { value: "ANALYSIS", label: "วิเคราะห์การเงิน" },
  { value: "COMPARISON", label: "เปรียบเทียบทางเลือก" },
  { value: "FEASIBILITY", label: "ประเมินเป้าหมาย" },
  { value: "INVERSE_PRICING", label: "หาราคาตามเป้ากำไร" },
  { value: "SENSITIVITY", label: "วิเคราะห์ความอ่อนไหว" },
];

/**
 * Pure 5-mode product-to-Decision-Lab transfer adapter.
 * Preserves unknown cost (null) strictly — never coerces null to "0".
 */
export function buildProductTransferInput(
  product: ProductRecord,
  mode: ProductTransferMode,
): DraftTransferInput {
  const context = {
    currency: "THB" as const,
    taxBasis: "EX_VAT" as const,
    horizonDays: 30,
    productLabel: product.name,
    source: product.source,
    quantityEvidence: "ASSUMPTION" as const,
  };

  if (mode === "ANALYSIS") {
    return {
      analysisType: "ANALYSIS",
      context,
      unitPriceSatang: product.unitPriceSatang,
      unitCostSatang: product.unitCostSatang,
      salesQuantity: 0,
      availableStock: null,
    };
  }

  if (mode === "COMPARISON") {
    return {
      analysisType: "COMPARISON",
      context,
      baseline: {
        unitPriceSatang: product.unitPriceSatang,
        unitCostSatang: product.unitCostSatang,
        salesQuantity: 0,
        availableStock: null,
      },
      scenario: {
        pricing: { type: "DIRECT", unitPriceSatang: product.unitPriceSatang },
        unitCostSatang: product.unitCostSatang,
        salesQuantity: 0,
        availableStock: null,
      },
    };
  }

  if (mode === "FEASIBILITY") {
    return {
      analysisType: "FEASIBILITY",
      context,
      unitPriceSatang: product.unitPriceSatang,
      unitCostSatang: product.unitCostSatang,
      availableStock: null,
      stockConstraint: "UNKNOWN",
      minimumRevenueSatang: null,
      minimumGrossProfitSatang: null,
    };
  }

  if (mode === "INVERSE_PRICING") {
    return {
      analysisType: "INVERSE_PRICING",
      context,
      salesQuantity: 0,
      unitCostSatang: product.unitCostSatang,
      minimumGrossProfitSatang: null,
      minimumUnitPriceSatang: null,
      maximumUnitPriceSatang: null,
    };
  }

  const p = BigInt(product.unitPriceSatang);
  const low = p > 0n ? (p - 1n).toString() : "0";
  const high = (p + 1n).toString();
  return {
    analysisType: "SENSITIVITY",
    context,
    baseline: {
      unitPriceSatang: product.unitPriceSatang,
      unitCostSatang: product.unitCostSatang,
      salesQuantity: 0,
      availableStock: null,
    },
    sweep: {
      axis: "UNIT_PRICE",
      valuesSatang: p === 0n ? ["0", "1", "2"] : [low, product.unitPriceSatang, high],
    },
    minimumGrossProfitSatang: null,
  };
}
