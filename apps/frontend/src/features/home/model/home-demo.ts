import type { ComparisonInput, EvaluationResult } from "@pronexia/contracts";

export const HOME_DEMO_INPUT = {
  analysisType: "COMPARISON",
  context: {
    currency: "THB",
    taxBasis: "EX_VAT",
    horizonDays: 30,
    productLabel: "เสื้อยืดคอตตอน",
    source: "DEMO",
    quantityEvidence: "ASSUMPTION",
  },
  baseline: {
    unitPriceSatang: "200000",
    unitCostSatang: "130000",
    salesQuantity: 100,
    availableStock: { units: 150, compatible: true },
  },
  scenario: {
    pricing: { type: "DISCOUNT_BPS", basisPoints: 1_000 },
    unitCostSatang: "130000",
    salesQuantity: 120,
    availableStock: { units: 150, compatible: true },
  },
} as const satisfies ComparisonInput;

export type HomeDemoSnapshot = Extract<EvaluationResult, { analysisType: "COMPARISON" }>;

/** Exact output of the existing engine for HOME_DEMO_INPUT; verified in the Home feature test. */
export const HOME_DEMO_SNAPSHOT = {
  analysisType: "COMPARISON",
  resolvedScenarioPriceSatang: "180000",
  baseline: {
    unitPriceSatang: "200000",
    unitCostSatang: "130000",
    salesQuantity: 100,
    revenueSatang: "20000000",
    cogsSatang: "13000000",
    grossProfitSatang: "7000000",
    grossMargin: { numerator: "7", denominator: "20" },
    remainingStock: 50,
    completeness: "COMPLETE",
    unavailable: [],
  },
  scenario: {
    unitPriceSatang: "180000",
    unitCostSatang: "130000",
    salesQuantity: 120,
    revenueSatang: "21600000",
    cogsSatang: "15600000",
    grossProfitSatang: "6000000",
    grossMargin: { numerator: "5", denominator: "18" },
    remainingStock: 30,
    completeness: "COMPLETE",
    unavailable: [],
  },
  delta: {
    revenueSatang: "1600000",
    revenueRelative: { numerator: "2", denominator: "25" },
    cogsSatang: "2600000",
    cogsRelative: { numerator: "1", denominator: "5" },
    grossProfitSatang: "-1000000",
    grossProfitRelative: { numerator: "-1", denominator: "7" },
    grossMarginPercentagePoints: { numerator: "-65", denominator: "9" },
    remainingStock: -20,
  },
} as const satisfies HomeDemoSnapshot;
