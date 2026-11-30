import { describe, expect, it } from "vitest";
import { ComparisonInputSchema, EvaluationInputSchema, type FeasibilityInput, type InversePricingInput } from "@pronexia/contracts";
import { evaluate } from "./simulation.js";

const context = {
  currency: "THB" as const,
  taxBasis: "EX_VAT" as const,
  horizonDays: 30,
  productLabel: "Reference item",
  source: "MANUAL" as const,
  quantityEvidence: "ASSUMPTION" as const,
};

function feasibility(
  price: bigint,
  cost: bigint | null,
  stock: number | null,
  revenue: bigint | null,
  grossProfit: bigint | null,
): FeasibilityInput {
  return {
    analysisType: "FEASIBILITY",
    context,
    unitPriceSatang: price.toString(),
    unitCostSatang: cost?.toString() ?? null,
    availableStock: stock,
    minimumRevenueSatang: revenue?.toString() ?? null,
    minimumGrossProfitSatang: grossProfit?.toString() ?? null,
  };
}

function inversePricing(
  salesQuantity: number,
  unitCostSatang: string | null,
  minimumGrossProfitSatang: string | null,
  minimumUnitPriceSatang: string | null = null,
  maximumUnitPriceSatang: string | null = null,
): InversePricingInput {
  return {
    analysisType: "INVERSE_PRICING",
    context,
    salesQuantity,
    unitCostSatang,
    minimumGrossProfitSatang,
    minimumUnitPriceSatang,
    maximumUnitPriceSatang,
  } as InversePricingInput;
}

describe("deterministic financial engine", () => {
  it("recommends the smallest supported price that meets the signed gross-profit target", () => {
    const result = evaluate(inversePricing(5, "13000", "50000"));
    expect(result.analysisType).toBe("INVERSE_PRICING");
    if (result.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");
    expect(result.status).toBe("FEASIBLE");
    expect(result.minimumRequiredUnitPriceSatang).toBe("23000");
    expect(result.recommendedUnitPriceSatang).toBe("23000");
    expect(result.businessFeasible).toBe(true);
    expect(result.supportedFeasible).toBe(true);
    expect(result.businessPriceInterval).toEqual({
      kind: "UNBOUNDED",
      minimum: { satang: "23000", reasons: ["GROSS_PROFIT_TARGET"] },
    });
    expect(result.supportedPriceInterval).toEqual({
      kind: "FINITE",
      minimum: { satang: "23000", reasons: ["GROSS_PROFIT_TARGET"] },
      maximum: { satang: "1000000000000", reasons: ["SUPPORTED_PRICE_CAP"] },
    });
    expect(result.grossProfitSurplusSatang).toBe("0");
    expect(result.grossProfitShortfallSatang).toBe("0");
    expect(result.result?.revenueSatang).toBe("115000");
    expect(result.result?.cogsSatang).toBe("65000");
    expect(result.result?.grossProfitSatang).toBe("50000");
    expect(result.result?.grossMargin).toEqual({ numerator: "10", denominator: "23" });
  });

  it("settles zero-quantity profit without inventing cost or recommending a price", () => {
    const met = evaluate(inversePricing(0, null, "0"));
    expect(met.analysisType).toBe("INVERSE_PRICING");
    if (met.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");
    expect(met.status).toBe("FEASIBLE");
    expect(met.completeness).toBe("COMPLETE");
    expect(met.recommendedUnitPriceSatang).toBeNull();
    expect(met.result?.unitPriceSatang).toBeNull();
    expect(met.result?.unitCostSatang).toBeNull();
    expect(met.result?.revenueSatang).toBe("0");
    expect(met.result?.cogsSatang).toBe("0");
    expect(met.result?.grossProfitSatang).toBe("0");
    expect(met.result?.grossMargin).toBeNull();
    expect(met.result?.unavailable).toEqual([{ metric: "grossMargin", reason: "ZERO_REVENUE" }]);
    expect(met.businessPriceInterval).toEqual({
      kind: "UNBOUNDED",
      minimum: { satang: "0", reasons: ["NONNEGATIVE_PRICE_FLOOR"] },
    });
    expect(met.supportedPriceInterval).toEqual({
      kind: "FINITE",
      minimum: { satang: "0", reasons: ["NONNEGATIVE_PRICE_FLOOR"] },
      maximum: { satang: "1000000000000", reasons: ["SUPPORTED_PRICE_CAP"] },
    });
    expect(met.grossProfitSurplusSatang).toBe("0");
    expect(met.grossProfitShortfallSatang).toBe("0");

    const impossible = evaluate(inversePricing(0, null, "1"));
    if (impossible.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");
    expect(impossible.status).toBe("INFEASIBLE");
    expect(impossible.businessFeasible).toBe(false);
    expect(impossible.supportedFeasible).toBe(false);
    expect(impossible.recommendedUnitPriceSatang).toBeNull();
    expect(impossible.result?.grossProfitSatang).toBe("0");
    expect(impossible.businessPriceInterval).toEqual({
      kind: "EMPTY",
      reason: "POSITIVE_TARGET_WITH_ZERO_QUANTITY",
      minimum: null,
      maximum: null,
    });
    expect(impossible.supportedPriceInterval).toEqual({
      kind: "EMPTY",
      reason: "POSITIVE_TARGET_WITH_ZERO_QUANTITY",
      minimum: null,
      maximum: null,
    });
    expect(impossible.grossProfitSurplusSatang).toBe("0");
    expect(impossible.grossProfitShortfallSatang).toBe("1");
  });

  it("keeps a selected but unknown-cost target partial and a missing target unevaluated", () => {
    const partial = evaluate(inversePricing(3, null, "0"));
    expect(partial.analysisType).toBe("INVERSE_PRICING");
    if (partial.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");
    expect(partial.status).toBe("PARTIAL");
    expect(partial.completeness).toBe("PARTIAL");
    expect(partial.businessFeasible).toBeNull();
    expect(partial.supportedFeasible).toBeNull();
    expect(partial.minimumRequiredUnitPriceSatang).toBeNull();
    expect(partial.recommendedUnitPriceSatang).toBeNull();
    expect(partial.result).toBeNull();
    expect(partial.businessPriceInterval).toEqual({ kind: "UNKNOWN", reason: "UNIT_COST_UNKNOWN_FOR_INVERSE_PRICING" });
    expect(partial.supportedPriceInterval).toEqual({ kind: "UNKNOWN", reason: "UNIT_COST_UNKNOWN_FOR_INVERSE_PRICING" });
    expect(partial.grossProfitSurplusSatang).toBeNull();
    expect(partial.grossProfitShortfallSatang).toBeNull();

    const unevaluated = evaluate(inversePricing(3, "13000", null));
    if (unevaluated.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");
    expect(unevaluated.status).toBe("NOT_EVALUATED");
    expect(unevaluated.businessFeasible).toBeNull();
    expect(unevaluated.supportedFeasible).toBeNull();
    expect(unevaluated.recommendedUnitPriceSatang).toBeNull();
    expect(unevaluated.result).toBeNull();
    expect(unevaluated.businessPriceInterval).toEqual({ kind: "NOT_EVALUATED", reason: "NO_TARGET_SELECTED" });
    expect(unevaluated.supportedPriceInterval).toEqual({ kind: "NOT_EVALUATED", reason: "NO_TARGET_SELECTED" });
    expect(unevaluated.grossProfitSurplusSatang).toBeNull();
    expect(unevaluated.grossProfitShortfallSatang).toBeNull();
  });

  it("uses signed ceiling arithmetic and distinguishes business bounds from price support", () => {
    const negative = evaluate(inversePricing(3, "10500", "-5000"));
    if (negative.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");
    expect(negative.minimumRequiredUnitPriceSatang).toBe("8834");
    expect(negative.recommendedUnitPriceSatang).toBe("8834");
    expect(negative.result?.grossProfitSatang).toBe("-4998");

    const zeroPriceFloor = evaluate(inversePricing(2, "3", "-9"));
    if (zeroPriceFloor.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");
    expect(zeroPriceFloor.minimumRequiredUnitPriceSatang).toBe("-1");
    expect(zeroPriceFloor.recommendedUnitPriceSatang).toBe("0");
    expect(zeroPriceFloor.result?.grossProfitSatang).toBe("-6");
    expect(zeroPriceFloor.businessPriceInterval).toEqual({
      kind: "UNBOUNDED",
      minimum: { satang: "0", reasons: ["NONNEGATIVE_PRICE_FLOOR"] },
    });
    expect(zeroPriceFloor.grossProfitSurplusSatang).toBe("3");

    const lowerBound = evaluate(inversePricing(5, "13000", "50000", "24000", "25000"));
    if (lowerBound.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");
    expect(lowerBound.minimumRequiredUnitPriceSatang).toBe("23000");
    expect(lowerBound.recommendedUnitPriceSatang).toBe("24000");
    expect(lowerBound.result?.grossProfitSatang).toBe("55000");
    expect(lowerBound.businessPriceInterval).toEqual({
      kind: "FINITE",
      minimum: { satang: "24000", reasons: ["USER_MINIMUM_PRICE"] },
      maximum: { satang: "25000", reasons: ["USER_MAXIMUM_PRICE"] },
    });
    expect(lowerBound.supportedPriceInterval).toEqual(lowerBound.businessPriceInterval);
    expect(lowerBound.grossProfitSurplusSatang).toBe("5000");
    expect(lowerBound.grossProfitShortfallSatang).toBe("0");

    const businessLimit = evaluate(inversePricing(5, "13000", "50000", null, "22000"));
    if (businessLimit.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");
    expect(businessLimit.status).toBe("INFEASIBLE");
    expect(businessLimit.businessFeasible).toBe(false);
    expect(businessLimit.supportedFeasible).toBe(false);
    expect(businessLimit.minimumRequiredUnitPriceSatang).toBe("23000");
    expect(businessLimit.recommendedUnitPriceSatang).toBeNull();
    expect(businessLimit.businessPriceInterval).toEqual({
      kind: "EMPTY",
      reason: "MINIMUM_PRICE_EXCEEDS_USER_MAXIMUM",
      minimum: { satang: "23000", reasons: ["GROSS_PROFIT_TARGET"] },
      maximum: { satang: "22000", reasons: ["USER_MAXIMUM_PRICE"] },
    });
    expect(businessLimit.supportedPriceInterval).toEqual({
      kind: "EMPTY",
      reason: "MINIMUM_PRICE_EXCEEDS_USER_MAXIMUM",
      minimum: null,
      maximum: { satang: "22000", reasons: ["USER_MAXIMUM_PRICE"] },
    });
    expect(businessLimit.grossProfitSurplusSatang).toBe("0");
    expect(businessLimit.grossProfitShortfallSatang).toBe("5000");

    const supportedLimit = evaluate(inversePricing(1, "0", "1000000000001"));
    if (supportedLimit.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");
    expect(supportedLimit.status).toBe("PARTIAL");
    expect(supportedLimit.businessFeasible).toBe(true);
    expect(supportedLimit.supportedFeasible).toBe(false);
    expect(supportedLimit.minimumRequiredUnitPriceSatang).toBe("1000000000001");
    expect(supportedLimit.recommendedUnitPriceSatang).toBeNull();
    expect(supportedLimit.businessPriceInterval).toEqual({
      kind: "UNBOUNDED",
      minimum: { satang: "1000000000001", reasons: ["GROSS_PROFIT_TARGET"] },
    });
    expect(supportedLimit.supportedPriceInterval).toEqual({
      kind: "EMPTY",
      reason: "MINIMUM_PRICE_EXCEEDS_SUPPORTED_CAP",
      minimum: null,
      maximum: { satang: "1000000000000", reasons: ["SUPPORTED_PRICE_CAP"] },
    });
    expect(supportedLimit.grossProfitSurplusSatang).toBe("0");
    expect(supportedLimit.grossProfitShortfallSatang).toBe("1");

    const bindingTie = evaluate(inversePricing(5, "13000", "50000", "23000", "1000000000000"));
    if (bindingTie.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");
    expect(bindingTie.recommendedUnitPriceSatang).toBe("23000");
    expect(bindingTie.businessPriceInterval).toEqual({
      kind: "FINITE",
      minimum: { satang: "23000", reasons: ["USER_MINIMUM_PRICE", "GROSS_PROFIT_TARGET"] },
      maximum: { satang: "1000000000000", reasons: ["USER_MAXIMUM_PRICE"] },
    });
    expect(bindingTie.supportedPriceInterval).toEqual({
      kind: "FINITE",
      minimum: { satang: "23000", reasons: ["USER_MINIMUM_PRICE", "GROSS_PROFIT_TARGET"] },
      maximum: { satang: "1000000000000", reasons: ["USER_MAXIMUM_PRICE", "SUPPORTED_PRICE_CAP"] },
    });

    const ceilingAtSupportCap = evaluate(inversePricing(1, "0", "1000000000001", null, "1000000000000"));
    if (ceilingAtSupportCap.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");
    expect(ceilingAtSupportCap.businessPriceInterval).toEqual({
      kind: "EMPTY",
      reason: "MINIMUM_PRICE_EXCEEDS_USER_MAXIMUM",
      minimum: { satang: "1000000000001", reasons: ["GROSS_PROFIT_TARGET"] },
      maximum: { satang: "1000000000000", reasons: ["USER_MAXIMUM_PRICE"] },
    });
    expect(ceilingAtSupportCap.supportedPriceInterval).toEqual({
      kind: "EMPTY",
      reason: "MINIMUM_PRICE_EXCEEDS_USER_MAXIMUM",
      minimum: null,
      maximum: { satang: "1000000000000", reasons: ["USER_MAXIMUM_PRICE", "SUPPORTED_PRICE_CAP"] },
    });
    expect(ceilingAtSupportCap.grossProfitShortfallSatang).toBe("1");

  });

  it("proves unknown-cost impossibility only from a known nonnegative-cost ceiling", () => {
    const impossibleAtBusinessCeiling = evaluate(inversePricing(2, null, "20", null, "9"));
    if (impossibleAtBusinessCeiling.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");
    expect(impossibleAtBusinessCeiling.status).toBe("INFEASIBLE");
    expect(impossibleAtBusinessCeiling.completeness).toBe("PARTIAL");
    expect(impossibleAtBusinessCeiling.businessFeasible).toBe(false);
    expect(impossibleAtBusinessCeiling.supportedFeasible).toBe(false);
    expect(impossibleAtBusinessCeiling.businessPriceInterval).toEqual({
      kind: "EMPTY",
      reason: "TARGET_EXCEEDS_MAXIMUM_POSSIBLE_GROSS_PROFIT",
      minimum: null,
      maximum: { satang: "9", reasons: ["USER_MAXIMUM_PRICE"] },
    });
    expect(impossibleAtBusinessCeiling.supportedPriceInterval).toEqual(impossibleAtBusinessCeiling.businessPriceInterval);
    expect(impossibleAtBusinessCeiling.grossProfitSurplusSatang).toBeNull();
    expect(impossibleAtBusinessCeiling.grossProfitShortfallSatang).toBeNull();

    const possibleAtBusinessCeiling = evaluate(inversePricing(2, null, "18", null, "9"));
    if (possibleAtBusinessCeiling.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");
    expect(possibleAtBusinessCeiling.status).toBe("PARTIAL");
    expect(possibleAtBusinessCeiling.businessPriceInterval).toEqual({
      kind: "UNKNOWN",
      reason: "UNIT_COST_UNKNOWN_FOR_INVERSE_PRICING",
    });
    expect(possibleAtBusinessCeiling.supportedPriceInterval).toEqual(possibleAtBusinessCeiling.businessPriceInterval);

    const impossibleOnlyInSupportedDomain = evaluate(inversePricing(1, null, "1000000000001"));
    if (impossibleOnlyInSupportedDomain.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");
    expect(impossibleOnlyInSupportedDomain.status).toBe("PARTIAL");
    expect(impossibleOnlyInSupportedDomain.businessFeasible).toBeNull();
    expect(impossibleOnlyInSupportedDomain.supportedFeasible).toBe(false);
    expect(impossibleOnlyInSupportedDomain.businessPriceInterval).toEqual({
      kind: "UNKNOWN",
      reason: "UNIT_COST_UNKNOWN_FOR_INVERSE_PRICING",
    });
    expect(impossibleOnlyInSupportedDomain.supportedPriceInterval).toEqual({
      kind: "EMPTY",
      reason: "TARGET_EXCEEDS_MAXIMUM_POSSIBLE_GROSS_PROFIT",
      minimum: null,
      maximum: { satang: "1000000000000", reasons: ["SUPPORTED_PRICE_CAP"] },
    });
    expect(impossibleOnlyInSupportedDomain.grossProfitSurplusSatang).toBeNull();
    expect(impossibleOnlyInSupportedDomain.grossProfitShortfallSatang).toBeNull();
  });

  it("accepts the supported price and quantity edges exactly", () => {
    const priceEdge = evaluate(inversePricing(1, "0", "1000000000000"));
    if (priceEdge.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");
    expect(priceEdge.status).toBe("FEASIBLE");
    expect(priceEdge.recommendedUnitPriceSatang).toBe("1000000000000");
    expect(priceEdge.result?.grossProfitSatang).toBe("1000000000000");
    expect(priceEdge.supportedPriceInterval).toEqual({
      kind: "FINITE",
      minimum: { satang: "1000000000000", reasons: ["GROSS_PROFIT_TARGET"] },
      maximum: { satang: "1000000000000", reasons: ["SUPPORTED_PRICE_CAP"] },
    });
    expect(priceEdge.grossProfitSurplusSatang).toBe("0");

    const quantityEdge = evaluate(inversePricing(1_000_000_000, "0", "1000000000000000000000"));
    if (quantityEdge.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");
    expect(quantityEdge.status).toBe("FEASIBLE");
    expect(quantityEdge.recommendedUnitPriceSatang).toBe("1000000000000");
    expect(quantityEdge.result?.revenueSatang).toBe("1000000000000000000000");
    expect(quantityEdge.result?.grossProfitSatang).toBe("1000000000000000000000");
  });

  it("retains a 102-digit derived threshold and reports exact supported-domain shortfall", () => {
    const target = "9".repeat(101);
    const result = evaluate(inversePricing(1, "1", target));
    if (result.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");
    const exactThreshold = `1${"0".repeat(101)}`;
    expect(target.length).toBe(101);
    expect(result.minimumRequiredUnitPriceSatang).toBe(exactThreshold);
    expect(result.minimumRequiredUnitPriceSatang?.length).toBe(102);
    expect(result.status).toBe("PARTIAL");
    expect(result.businessPriceInterval).toEqual({
      kind: "UNBOUNDED",
      minimum: { satang: exactThreshold, reasons: ["GROSS_PROFIT_TARGET"] },
    });
    expect(result.supportedPriceInterval).toEqual({
      kind: "EMPTY",
      reason: "MINIMUM_PRICE_EXCEEDS_SUPPORTED_CAP",
      minimum: null,
      maximum: { satang: "1000000000000", reasons: ["SUPPORTED_PRICE_CAP"] },
    });
    expect(result.grossProfitShortfallSatang).toBe((BigInt(target) - 999_999_999_999n).toString());

    const maximumLossAtUserCeiling = evaluate(inversePricing(1_000_000_000, "1000000000000", target, null, "0"));
    if (maximumLossAtUserCeiling.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");
    const exactShortfall = BigInt(target) + 1_000_000_000_000n * 1_000_000_000n;
    expect(maximumLossAtUserCeiling.status).toBe("INFEASIBLE");
    expect(maximumLossAtUserCeiling.grossProfitShortfallSatang).toBe(exactShortfall.toString());
    expect(maximumLossAtUserCeiling.grossProfitShortfallSatang?.length).toBe(102);
  });

  it("matches the exact baseline and scenario reference arithmetic", () => {
    const input = ComparisonInputSchema.parse({
      analysisType: "COMPARISON",
      context,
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
    });
    const result = evaluate(input);
    expect(result.analysisType).toBe("COMPARISON");
    if (result.analysisType !== "COMPARISON") throw new Error("Expected comparison result");
    expect(result.resolvedScenarioPriceSatang).toBe("180000");
    expect(result.baseline.revenueSatang).toBe("20000000");
    expect(result.baseline.cogsSatang).toBe("13000000");
    expect(result.baseline.grossProfitSatang).toBe("7000000");
    expect(result.baseline.grossMargin).toEqual({ numerator: "7", denominator: "20" });
    expect(result.baseline.remainingStock).toBe(50);
    expect(result.scenario.revenueSatang).toBe("21600000");
    expect(result.scenario.grossProfitSatang).toBe("6000000");
    expect(result.scenario.grossMargin).toEqual({ numerator: "5", denominator: "18" });
    expect(result.delta.revenueSatang).toBe("1600000");
    expect(result.delta.revenueRelative).toEqual({ numerator: "2", denominator: "25" });
    expect(result.delta.cogsSatang).toBe("2600000");
    expect(result.delta.cogsRelative).toEqual({ numerator: "1", denominator: "5" });
    expect(result.delta.grossProfitSatang).toBe("-1000000");
    expect(result.delta.grossMarginPercentagePoints).toEqual({ numerator: "-65", denominator: "9" });
  });

  it("preserves unknown cost at zero quantity while resolving zero COGS and profit", () => {
    const input = EvaluationInputSchema.parse({
      analysisType: "ANALYSIS",
      context,
      unitPriceSatang: "10000",
      unitCostSatang: null,
      salesQuantity: 0,
      availableStock: null,
    });
    const result = evaluate(input);
    expect(result.analysisType).toBe("ANALYSIS");
    if (result.analysisType !== "ANALYSIS") throw new Error("Expected analysis result");
    expect(result.result.unitCostSatang).toBeNull();
    expect(result.result.revenueSatang).toBe("0");
    expect(result.result.cogsSatang).toBe("0");
    expect(result.result.grossProfitSatang).toBe("0");
    expect(result.result.grossMargin).toBeNull();
  });

  it("keeps revenue available when positive sales have unknown unit cost", () => {
    const input = EvaluationInputSchema.parse({
      analysisType: "ANALYSIS",
      context,
      unitPriceSatang: "10000",
      unitCostSatang: null,
      salesQuantity: 3,
      availableStock: null,
    });
    const result = evaluate(input);
    if (result.analysisType !== "ANALYSIS") throw new Error("Expected analysis result");
    expect(result.result.revenueSatang).toBe("30000");
    expect(result.result.cogsSatang).toBeNull();
    expect(result.result.grossProfitSatang).toBeNull();
    expect(result.result.completeness).toBe("PARTIAL");
  });

  it("rejects an assumed quantity above compatible stock but preserves historical observations", () => {
    const assumed = {
      analysisType: "ANALYSIS",
      context,
      unitPriceSatang: "10000",
      unitCostSatang: "5000",
      salesQuantity: 11,
      availableStock: { units: 10, compatible: true },
    };
    expect(EvaluationInputSchema.safeParse(assumed).success).toBe(false);
    const observed = EvaluationInputSchema.parse({
      ...assumed,
      context: { ...context, quantityEvidence: "REPORTED_OBSERVATION" },
    });
    const result = evaluate(observed);
    if (result.analysisType !== "ANALYSIS") throw new Error("Expected analysis result");
    expect(result.result.remainingStock).toBeNull();
  });

  it("solves the exact loss-cap example and detects impossible revenue bounds", () => {
    const result = evaluate(feasibility(1_000_000n, 1_050_000n, 20, 8_000_000n, -500_000n));
    expect(result.analysisType).toBe("FEASIBILITY");
    if (result.analysisType !== "FEASIBILITY") throw new Error("Expected feasibility result");
    expect(result.status).toBe("FEASIBLE");
    expect(result.bounds).toEqual({ kind: "FINITE", minimum: "8", maximum: "10" });

    const impossible = evaluate(feasibility(1_000_000n, 1_050_000n, 20, 12_000_000n, -500_000n));
    if (impossible.analysisType !== "FEASIBILITY") throw new Error("Expected feasibility result");
    expect(impossible.status).toBe("INFEASIBLE");
    expect(impossible.bounds.kind).toBe("EMPTY");
  });

  it("matches exact feasible and integer-ceiling gross-profit capacity fixtures", () => {
    const feasible = evaluate(feasibility(180_000n, 130_000n, 150, null, 7_000_000n));
    if (feasible.analysisType !== "FEASIBILITY") throw new Error("Expected feasibility result");
    expect(feasible.bounds).toEqual({ kind: "FINITE", minimum: "140", maximum: "150" });
    expect(feasible.maxGrossProfitSatang).toBe("7500000");
    expect(feasible.shortfallGrossProfitSatang).toBe("0");

    const ceiling = evaluate(feasibility(190_000n, 130_000n, 150, null, 7_000_000n));
    if (ceiling.analysisType !== "FEASIBILITY") throw new Error("Expected feasibility result");
    expect(ceiling.bounds).toEqual({ kind: "FINITE", minimum: "117", maximum: "150" });
    expect(ceiling.maxGrossProfitSatang).toBe("9000000");
  });

  it("does not call selling all stock the maximum when each unit loses money", () => {
    const result = evaluate(feasibility(10_000n, 10_500n, 10, null, null));
    if (result.analysisType !== "FEASIBILITY") throw new Error("Expected feasibility result");
    expect(result.status).toBe("NOT_EVALUATED");
    const targeted = evaluate(feasibility(10_000n, 10_500n, 10, null, -500n));
    if (targeted.analysisType !== "FEASIBILITY") throw new Error("Expected feasibility result");
    expect(targeted.status).toBe("FEASIBLE");
    expect(targeted.bounds).toEqual({ kind: "FINITE", minimum: "0", maximum: "1" });
  });

  it("proves zero-stock zero-profit with unknown cost without imputing cost", () => {
    const result = evaluate(feasibility(180_000n, null, 0, null, 0n));
    if (result.analysisType !== "FEASIBILITY") throw new Error("Expected feasibility result");
    expect(result.status).toBe("FEASIBLE");
    expect(result.bounds).toEqual({ kind: "FINITE", minimum: "0", maximum: "0" });
    expect(result.completeness).toBe("COMPLETE");
    expect(result.maxGrossProfitSatang).toBe("0");
  });

  it("reports the stock-limited maximum gross profit and exact target shortfall", () => {
    const result = evaluate(feasibility(180_000n, 130_000n, 100, null, 7_000_000n));
    if (result.analysisType !== "FEASIBILITY") throw new Error("Expected feasibility result");
    expect(result.status).toBe("INFEASIBLE");
    expect(result.bounds.kind).toBe("EMPTY");
    expect(result.maxGrossProfitSatang).toBe("5000000");
    expect(result.shortfallGrossProfitSatang).toBe("2000000");
  });

  it("reports zero maximum profit for a negative unit margin", () => {
    const result = evaluate(feasibility(1_000n, 1_500n, 5, null, -1_200n));
    if (result.analysisType !== "FEASIBILITY") throw new Error("Expected feasibility result");
    expect(result.bounds).toEqual({ kind: "FINITE", minimum: "0", maximum: "2" });
    expect(result.maxGrossProfitSatang).toBe("0");
    expect(result.shortfallGrossProfitSatang).toBe("0");
  });

  it("distinguishes meaningful feasibility with unknown cost from no selected target", () => {
    const result = evaluate(feasibility(180_000n, null, 150, null, 7_000_000n));
    if (result.analysisType !== "FEASIBILITY") throw new Error("Expected feasibility result");
    expect(result.status).toBe("PARTIAL");
    expect(result.completeness).toBe("PARTIAL");
    expect(result.bounds).toEqual({ kind: "UNKNOWN", minimum: "39", maximum: "150" });
  });

  it("proves zero-price revenue targets impossible and keeps huge bounds as strings", () => {
    const zeroPrice = evaluate(feasibility(0n, null, null, 1n, null));
    if (zeroPrice.analysisType !== "FEASIBILITY") throw new Error("Expected feasibility result");
    expect(zeroPrice.status).toBe("INFEASIBLE");

    const huge = evaluate(feasibility(1n, null, null, null, 10n ** 21n));
    if (huge.analysisType !== "FEASIBILITY") throw new Error("Expected feasibility result");
    expect(huge.status).toBe("PARTIAL");
    expect(huge.bounds).toEqual({ kind: "UNKNOWN", minimum: "1000000000000000000000", maximum: null });
  });

  it("distinguishes unknown stock from a non-applicable stock constraint", () => {
    const unknown = evaluate(feasibility(1_000n, 500n, null, 2_000n, null));
    if (unknown.analysisType !== "FEASIBILITY") throw new Error("Expected feasibility result");
    expect(unknown.status).toBe("PARTIAL");
    expect(unknown.bounds).toEqual({ kind: "UNKNOWN", minimum: "2", maximum: null });

    const notApplicable = evaluate({
      ...feasibility(1_000n, 500n, null, 2_000n, null),
      stockConstraint: "NOT_APPLICABLE",
    });
    if (notApplicable.analysisType !== "FEASIBILITY") throw new Error("Expected feasibility result");
    expect(notApplicable.status).toBe("FEASIBLE");
    expect(notApplicable.bounds).toEqual({ kind: "UNBOUNDED", minimum: "2" });
  });

  it("matches an independent exhaustive integer oracle across small signed cases", () => {
    for (let price = 0n; price <= 8n; price += 1n) {
      for (let cost = 0n; cost <= 8n; cost += 1n) {
        for (let stock = 0; stock <= 10; stock += 1) {
          for (let revenueTarget = 0n; revenueTarget <= 25n; revenueTarget += 7n) {
            for (let profitTarget = -12n; profitTarget <= 12n; profitTarget += 7n) {
              const result = evaluate(feasibility(price, cost, stock, revenueTarget, profitTarget));
              if (result.analysisType !== "FEASIBILITY") throw new Error("Expected feasibility result");
              const satisfying: number[] = [];
              for (let quantity = 0; quantity <= stock; quantity += 1) {
                const revenue = price * BigInt(quantity);
                const profit = (price - cost) * BigInt(quantity);
                if (revenue >= revenueTarget && profit >= profitTarget) satisfying.push(quantity);
              }
              if (satisfying.length === 0) {
                expect(result.status).toBe("INFEASIBLE");
                expect(result.bounds.kind).toBe("EMPTY");
              } else {
                expect(result.status).toBe("FEASIBLE");
                expect(result.bounds).toEqual({
                  kind: "FINITE",
                  minimum: String(Math.min(...satisfying)),
                  maximum: String(Math.max(...satisfying)),
                });
              }
            }
          }
        }
      }
    }
  });
});
