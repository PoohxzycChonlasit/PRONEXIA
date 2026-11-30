import { describe, expect, it } from "vitest";
import { canonicalJson, saveIntentMatchesRecord } from "./save-intent.js";
import { CURRENT_MODEL_VERSION, EvaluationEnvelopeSchema, EvaluationInputSchema, EvaluationResultSchema, ExperimentDetailResponseSchema, ExperimentSummarySchema, HistoryResponseSchema, LEGACY_MODEL_VERSION, NonNegativeMoneySchema, PREVIOUS_MODEL_VERSION, RatioSchema, SaveRequestSchema, SUPPORTED_MODEL_VERSIONS } from "./schemas.js";

const inversePricingInput = {
  analysisType: "INVERSE_PRICING" as const,
  context: { currency: "THB" as const, taxBasis: "EX_VAT" as const, horizonDays: 30, productLabel: null, source: "MANUAL" as const, quantityEvidence: "ASSUMPTION" as const },
  salesQuantity: 5,
  unitCostSatang: "13000",
  minimumGrossProfitSatang: "50000",
  minimumUnitPriceSatang: null,
  maximumUnitPriceSatang: null,
};

describe("shared wire contracts", () => {
  it("accepts explicit inverse-pricing inputs and rejects missing or contradictory values", () => {
    expect(EvaluationInputSchema.safeParse(inversePricingInput).success).toBe(true);
    expect(EvaluationInputSchema.safeParse({ ...inversePricingInput, salesQuantity: 0, unitCostSatang: null, minimumGrossProfitSatang: "0" }).success).toBe(true);
    expect(EvaluationInputSchema.safeParse({ ...inversePricingInput, minimumUnitPriceSatang: "1000000000001" }).success).toBe(false);
    expect(EvaluationInputSchema.safeParse({ ...inversePricingInput, maximumUnitPriceSatang: undefined }).success).toBe(true);
    expect(EvaluationInputSchema.safeParse({ ...inversePricingInput, minimumUnitPriceSatang: undefined }).success).toBe(true);
    expect(EvaluationInputSchema.safeParse({ ...inversePricingInput, maximumUnitPriceSatang: "1000000000000" }).success).toBe(true);
    expect(EvaluationInputSchema.safeParse({ ...inversePricingInput, maximumUnitPriceSatang: "1000000000001" }).success).toBe(false);
    expect(EvaluationInputSchema.safeParse({ ...inversePricingInput, unitCostSatang: "1000000000001" }).success).toBe(false);
    expect(EvaluationInputSchema.safeParse({ ...inversePricingInput, minimumGrossProfitSatang: undefined }).success).toBe(false);
    expect(EvaluationInputSchema.safeParse({ ...inversePricingInput, unitCostSatang: undefined }).success).toBe(false);
    expect(EvaluationInputSchema.safeParse({ ...inversePricingInput, salesQuantity: -1 }).success).toBe(false);
    expect(EvaluationInputSchema.safeParse({ ...inversePricingInput, salesQuantity: 1_000_000_001 }).success).toBe(false);
    expect(EvaluationInputSchema.safeParse({ ...inversePricingInput, salesQuantity: 1.5 }).success).toBe(false);
    expect(EvaluationInputSchema.safeParse({ ...inversePricingInput, salesQuantity: Number.MAX_SAFE_INTEGER + 1 }).success).toBe(false);
    expect(EvaluationInputSchema.safeParse({ ...inversePricingInput, minimumUnitPriceSatang: "200", maximumUnitPriceSatang: "199" }).success).toBe(false);
    expect(EvaluationInputSchema.safeParse({ ...inversePricingInput, minimumUnitPriceSatang: "-1" }).success).toBe(false);
  });

  it("versions sensitivity at 1.3 and inverse-pricing at 1.2 while retaining 1.0/1.1 historical parsing", () => {
    expect(CURRENT_MODEL_VERSION).toBe("1.3.0");
    expect(PREVIOUS_MODEL_VERSION).toBe("1.1.0");
    expect(SUPPORTED_MODEL_VERSIONS).toEqual(["1.0.0", "1.1.0", "1.2.0", "1.3.0"]);
    const envelope = {
      requestId: "123e4567-e89b-42d3-a456-426614174101",
      modelVersion: "1.2.0",
      schemaVersion: 1,
      inputSnapshot: inversePricingInput,
      resultSnapshot: {
        analysisType: "INVERSE_PRICING",
        status: "FEASIBLE",
        completeness: "COMPLETE",
        businessFeasible: true,
        supportedFeasible: true,
        minimumRequiredUnitPriceSatang: "23000",
        recommendedUnitPriceSatang: "23000",
        businessPriceInterval: {
          kind: "UNBOUNDED",
          minimum: { satang: "23000", reasons: ["GROSS_PROFIT_TARGET"] },
        },
        supportedPriceInterval: {
          kind: "FINITE",
          minimum: { satang: "23000", reasons: ["GROSS_PROFIT_TARGET"] },
          maximum: { satang: "1000000000000", reasons: ["SUPPORTED_PRICE_CAP"] },
        },
        grossProfitSurplusSatang: "0",
        grossProfitShortfallSatang: "0",
        result: {
          unitPriceSatang: "23000",
          unitCostSatang: "13000",
          salesQuantity: 5,
          revenueSatang: "115000",
          cogsSatang: "65000",
          grossProfitSatang: "50000",
          grossMargin: { numerator: "10", denominator: "23" },
          remainingStock: null,
          completeness: "COMPLETE",
          unavailable: [],
        },
        limitations: [],
      },
    };
    const currentParse = EvaluationEnvelopeSchema.safeParse(envelope);
    expect(currentParse.success, currentParse.success ? "" : JSON.stringify(currentParse.error.issues)).toBe(true);
    expect(EvaluationEnvelopeSchema.safeParse({ ...envelope, modelVersion: "1.0.0" }).success).toBe(false);
    expect(EvaluationEnvelopeSchema.safeParse({ ...envelope, modelVersion: "1.1.0" }).success).toBe(false);

    const previousAnalysis = {
      analysisType: "ANALYSIS",
      context: inversePricingInput.context,
      unitPriceSatang: "23000",
      unitCostSatang: "13000",
      salesQuantity: 5,
      availableStock: null,
    };
    const previousResult = {
      analysisType: "ANALYSIS",
      result: {
        unitPriceSatang: "23000",
        unitCostSatang: "13000",
        salesQuantity: 5,
        revenueSatang: "115000",
        cogsSatang: "65000",
        grossProfitSatang: "50000",
        grossMargin: { numerator: "10", denominator: "23" },
        remainingStock: null,
        completeness: "COMPLETE",
        unavailable: [{ metric: "remainingStock", reason: "STOCK_UNKNOWN" }],
      },
    };
    expect(EvaluationEnvelopeSchema.safeParse({
      ...envelope,
      modelVersion: "1.1.0",
      inputSnapshot: previousAnalysis,
      resultSnapshot: previousResult,
    }).success).toBe(true);

    const zeroQuantity = {
      ...envelope,
      inputSnapshot: { ...inversePricingInput, salesQuantity: 0, unitCostSatang: null, minimumGrossProfitSatang: "0" },
      resultSnapshot: {
        analysisType: "INVERSE_PRICING",
        status: "FEASIBLE",
        completeness: "COMPLETE",
        businessFeasible: true,
        supportedFeasible: true,
        minimumRequiredUnitPriceSatang: null,
        recommendedUnitPriceSatang: null,
        businessPriceInterval: {
          kind: "UNBOUNDED",
          minimum: { satang: "0", reasons: ["NONNEGATIVE_PRICE_FLOOR"] },
        },
        supportedPriceInterval: {
          kind: "FINITE",
          minimum: { satang: "0", reasons: ["NONNEGATIVE_PRICE_FLOOR"] },
          maximum: { satang: "1000000000000", reasons: ["SUPPORTED_PRICE_CAP"] },
        },
        grossProfitSurplusSatang: "0",
        grossProfitShortfallSatang: "0",
        result: {
          unitPriceSatang: null,
          unitCostSatang: null,
          salesQuantity: 0,
          revenueSatang: "0",
          cogsSatang: "0",
          grossProfitSatang: "0",
          grossMargin: null,
          remainingStock: null,
          completeness: "COMPLETE",
          unavailable: [{ metric: "grossMargin", reason: "ZERO_REVENUE" }],
        },
        limitations: [],
      },
    };
    expect(EvaluationEnvelopeSchema.safeParse(zeroQuantity).success).toBe(true);

    const notEvaluated = {
      ...envelope,
      inputSnapshot: { ...inversePricingInput, minimumGrossProfitSatang: null },
      resultSnapshot: {
        analysisType: "INVERSE_PRICING",
        status: "NOT_EVALUATED",
        completeness: "COMPLETE",
        businessFeasible: null,
        supportedFeasible: null,
        minimumRequiredUnitPriceSatang: null,
        recommendedUnitPriceSatang: null,
        businessPriceInterval: { kind: "NOT_EVALUATED", reason: "NO_TARGET_SELECTED" },
        supportedPriceInterval: { kind: "NOT_EVALUATED", reason: "NO_TARGET_SELECTED" },
        grossProfitSurplusSatang: null,
        grossProfitShortfallSatang: null,
        result: null,
        limitations: ["NO_TARGET_SELECTED"],
      },
    };
    expect(EvaluationEnvelopeSchema.safeParse(notEvaluated).success).toBe(true);
    expect(EvaluationEnvelopeSchema.safeParse({
      ...notEvaluated,
      resultSnapshot: { ...notEvaluated.resultSnapshot, status: "FEASIBLE" },
    }).success).toBe(false);

    const unknownCost = {
      ...envelope,
      inputSnapshot: { ...inversePricingInput, unitCostSatang: null },
      resultSnapshot: {
        analysisType: "INVERSE_PRICING",
        status: "PARTIAL",
        completeness: "PARTIAL",
        businessFeasible: null,
        supportedFeasible: null,
        minimumRequiredUnitPriceSatang: null,
        recommendedUnitPriceSatang: null,
        businessPriceInterval: { kind: "UNKNOWN", reason: "UNIT_COST_UNKNOWN_FOR_INVERSE_PRICING" },
        supportedPriceInterval: { kind: "UNKNOWN", reason: "UNIT_COST_UNKNOWN_FOR_INVERSE_PRICING" },
        grossProfitSurplusSatang: null,
        grossProfitShortfallSatang: null,
        result: null,
        limitations: ["UNIT_COST_UNKNOWN_FOR_INVERSE_PRICING"],
      },
    };
    expect(EvaluationEnvelopeSchema.safeParse(unknownCost).success).toBe(true);
    expect(EvaluationEnvelopeSchema.safeParse({
      ...unknownCost,
      resultSnapshot: { ...unknownCost.resultSnapshot, status: "FEASIBLE" },
    }).success).toBe(false);
    expect(EvaluationEnvelopeSchema.safeParse({
      ...unknownCost,
      resultSnapshot: { ...unknownCost.resultSnapshot, result: zeroQuantity.resultSnapshot.result },
    }).success).toBe(false);

    const aboveSupportedDomain = {
      ...envelope,
      inputSnapshot: { ...inversePricingInput, salesQuantity: 1, unitCostSatang: "0", minimumGrossProfitSatang: "1000000000001" },
      resultSnapshot: {
        analysisType: "INVERSE_PRICING",
        status: "PARTIAL",
        completeness: "COMPLETE",
        businessFeasible: true,
        supportedFeasible: false,
        minimumRequiredUnitPriceSatang: "1000000000001",
        recommendedUnitPriceSatang: null,
        businessPriceInterval: {
          kind: "UNBOUNDED",
          minimum: { satang: "1000000000001", reasons: ["GROSS_PROFIT_TARGET"] },
        },
        supportedPriceInterval: {
          kind: "EMPTY",
          reason: "MINIMUM_PRICE_EXCEEDS_SUPPORTED_CAP",
          minimum: null,
          maximum: { satang: "1000000000000", reasons: ["SUPPORTED_PRICE_CAP"] },
        },
        grossProfitSurplusSatang: "0",
        grossProfitShortfallSatang: "1",
        result: null,
        limitations: ["MINIMUM_REQUIRED_PRICE_OUTSIDE_SUPPORTED_DOMAIN"],
      },
    };
    expect(EvaluationEnvelopeSchema.safeParse(aboveSupportedDomain).success).toBe(true);
    expect(EvaluationResultSchema.safeParse({
      ...aboveSupportedDomain.resultSnapshot,
      minimumRequiredUnitPriceSatang: `1${"0".repeat(101)}`,
      businessPriceInterval: {
        kind: "UNBOUNDED",
        minimum: { satang: `1${"0".repeat(101)}`, reasons: ["GROSS_PROFIT_TARGET"] },
      },
      grossProfitShortfallSatang: "9".repeat(102),
    }).success).toBe(true);
    expect(EvaluationResultSchema.safeParse({
      ...aboveSupportedDomain.resultSnapshot,
      supportedPriceInterval: {
        kind: "UNBOUNDED",
        minimum: { satang: "0", reasons: ["NONNEGATIVE_PRICE_FLOOR"] },
      },
    }).success).toBe(false);

    const record = {
      id: "123e4567-e89b-42d3-a456-426614174102",
      saveRequestId: "123e4567-e89b-42d3-a456-426614174103",
      title: "Inverse pricing reference",
      analysisType: "INVERSE_PRICING",
      modelVersion: CURRENT_MODEL_VERSION,
      schemaVersion: 1,
      inputSnapshot: inversePricingInput,
      resultSnapshot: envelope.resultSnapshot,
      createdAt: "2026-11-30T00:00:00.000Z",
    };
    const summary = {
      id: record.id,
      saveRequestId: record.saveRequestId,
      title: record.title,
      analysisType: record.analysisType,
      modelVersion: record.modelVersion,
      schemaVersion: record.schemaVersion,
      createdAt: record.createdAt,
    };
    expect(ExperimentDetailResponseSchema.safeParse(record).success).toBe(true);
    expect(ExperimentSummarySchema.safeParse(summary).success).toBe(true);
    expect(HistoryResponseSchema.safeParse({ items: [summary], nextCursor: null }).success).toBe(true);
  });

  it("compares canonical JSON without losing array order or null intent", () => {
    expect(canonicalJson({ amount: "1", optional: null })).toBe(canonicalJson({ optional: null, amount: "1" }));
    expect(canonicalJson([1, 2])).not.toBe(canonicalJson([2, 1]));
    expect(canonicalJson({ optional: null })).not.toBe(canonicalJson({}));
  });

  it("matches a complete validated save intent against its record snapshot", () => {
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
    const intent = SaveRequestSchema.parse({
      saveRequestId,
      title: "Synthetic intent",
      evaluation: {
        requestId: "123e4567-e89b-42d3-a456-426614174002",
        modelVersion: LEGACY_MODEL_VERSION,
        schemaVersion: 1,
        inputSnapshot,
        resultSnapshot,
      },
    });
    const record = ExperimentDetailResponseSchema.parse({
      id: "123e4567-e89b-42d3-a456-426614174003",
      saveRequestId,
      title: "Synthetic intent",
      analysisType: "ANALYSIS",
      modelVersion: LEGACY_MODEL_VERSION,
      schemaVersion: 1,
      inputSnapshot: {
        availableStock: null,
        salesQuantity: 0,
        unitCostSatang: "1000",
        unitPriceSatang: "2000",
        context: { quantityEvidence: "ASSUMPTION", source: "MANUAL", productLabel: null, horizonDays: 30, taxBasis: "EX_VAT", currency: "THB" },
        analysisType: "ANALYSIS",
      },
      resultSnapshot: {
        result: {
          unavailable: [],
          completeness: "COMPLETE",
          remainingStock: null,
          grossMargin: null,
          grossProfitSatang: "0",
          cogsSatang: "0",
          revenueSatang: "0",
          salesQuantity: 0,
          unitCostSatang: "1000",
          unitPriceSatang: "2000",
        },
        analysisType: "ANALYSIS",
      },
      createdAt: "2026-11-29T00:00:00.000Z",
    });
    expect(saveIntentMatchesRecord(intent, record)).toBe(true);

    const changedResult = ExperimentDetailResponseSchema.parse({
      ...record,
      resultSnapshot: {
        ...resultSnapshot,
        result: { ...resultSnapshot.result, grossProfitSatang: "1" },
      },
    });
    expect(saveIntentMatchesRecord(intent, changedResult)).toBe(false);
  });

  it("accepts exact zero and rejects malformed or unsafe money strings", () => {
    expect(NonNegativeMoneySchema.safeParse("0").success).toBe(true);
    expect(NonNegativeMoneySchema.safeParse("9007199254740993").success).toBe(true);
    expect(NonNegativeMoneySchema.safeParse("1.01").success).toBe(false);
    expect(NonNegativeMoneySchema.safeParse("01").success).toBe(false);
    expect(NonNegativeMoneySchema.safeParse("-1").success).toBe(false);
  });

  it("requires exact ratios to use a reduced, positive denominator", () => {
    expect(RatioSchema.safeParse({ numerator: "5", denominator: "18" }).success).toBe(true);
    expect(RatioSchema.safeParse({ numerator: "10", denominator: "36" }).success).toBe(false);
    expect(RatioSchema.safeParse({ numerator: "1", denominator: "0" }).success).toBe(false);
  });

  it("rejects undeclared properties on business inputs", () => {
    const input = {
      analysisType: "ANALYSIS",
      context: {
        currency: "THB",
        taxBasis: "EX_VAT",
        horizonDays: 30,
        productLabel: null,
        source: "MANUAL",
        quantityEvidence: "ASSUMPTION",
      },
      unitPriceSatang: "20000",
      unitCostSatang: "13000",
      salesQuantity: 1,
      availableStock: null,
      unexpected: true,
    };
    expect(EvaluationInputSchema.safeParse(input).success).toBe(false);
  });

  it("distinguishes unknown, applicable, and inapplicable feasibility stock", () => {
    const input = {
      analysisType: "FEASIBILITY",
      context: { currency: "THB", taxBasis: "EX_VAT", horizonDays: 30, productLabel: null, source: "MANUAL", quantityEvidence: "ASSUMPTION" },
      unitPriceSatang: "10000",
      unitCostSatang: "5000",
      availableStock: null,
      minimumRevenueSatang: "10000",
      minimumGrossProfitSatang: null,
    };
    expect(EvaluationInputSchema.safeParse(input).success).toBe(true);
    expect(EvaluationInputSchema.safeParse({ ...input, stockConstraint: "UNKNOWN" }).success).toBe(true);
    expect(EvaluationInputSchema.safeParse({ ...input, stockConstraint: "APPLICABLE" }).success).toBe(false);
    expect(EvaluationInputSchema.safeParse({ ...input, availableStock: 20, stockConstraint: "NOT_APPLICABLE" }).success).toBe(false);
    expect(EvaluationInputSchema.safeParse({ ...input, availableStock: 20, stockConstraint: "APPLICABLE" }).success).toBe(true);
    expect(EvaluationInputSchema.safeParse({ ...input, stockConstraint: "NOT_APPLICABLE" }).success).toBe(true);
  });

  it("reads legacy snapshots while requiring the current model for partial feasibility", () => {
    const inputSnapshot = {
      analysisType: "FEASIBILITY",
      context: { currency: "THB", taxBasis: "EX_VAT", horizonDays: 30, productLabel: null, source: "MANUAL", quantityEvidence: "ASSUMPTION" },
      unitPriceSatang: "10000",
      unitCostSatang: null,
      availableStock: null,
      minimumRevenueSatang: null,
      minimumGrossProfitSatang: "10000",
    };
    const envelope = {
      requestId: "26d02a7c-253d-49e7-b060-6d3076e0c4c4",
      schemaVersion: 1,
      inputSnapshot,
      resultSnapshot: {
        analysisType: "FEASIBILITY",
        status: "NOT_EVALUATED",
        completeness: "PARTIAL",
        bounds: { kind: "UNKNOWN", minimum: "1", maximum: null },
        knownConstraints: [],
        limitations: ["UNIT_COST_UNKNOWN_FOR_GROSS_PROFIT_TARGET"],
      },
    };
    const legacy = { ...envelope, modelVersion: LEGACY_MODEL_VERSION };
    expect(EvaluationEnvelopeSchema.safeParse(legacy).success).toBe(true);
    const currentPartial = {
      ...legacy,
      modelVersion: CURRENT_MODEL_VERSION,
      resultSnapshot: { ...envelope.resultSnapshot, status: "PARTIAL", maxGrossProfitSatang: null, shortfallGrossProfitSatang: null },
    };
    expect(EvaluationEnvelopeSchema.safeParse(currentPartial).success).toBe(true);
    expect(EvaluationEnvelopeSchema.safeParse({ ...currentPartial, modelVersion: LEGACY_MODEL_VERSION }).success).toBe(false);
    expect(EvaluationEnvelopeSchema.safeParse({ ...currentPartial, modelVersion: "9.9.9" }).success).toBe(false);
  });

  it("enforces model-specific comparison and feasibility snapshot shapes", () => {
    const context = { currency: "THB", taxBasis: "EX_VAT", horizonDays: 30, productLabel: null, source: "MANUAL", quantityEvidence: "ASSUMPTION" };
    const comparisonInput = {
      analysisType: "COMPARISON",
      context,
      baseline: { unitPriceSatang: "20000", unitCostSatang: "10000", salesQuantity: 1, availableStock: null },
      scenario: { pricing: { type: "DIRECT", unitPriceSatang: "18000" }, unitCostSatang: "10000", salesQuantity: 1, availableStock: null },
    };
    const comparisonResult = {
      analysisType: "COMPARISON",
      resolvedScenarioPriceSatang: "18000",
      baseline: { unitPriceSatang: "20000", unitCostSatang: "10000", salesQuantity: 1, revenueSatang: "20000", cogsSatang: "10000", grossProfitSatang: "10000", grossMargin: { numerator: "1", denominator: "2" }, remainingStock: null, completeness: "COMPLETE", unavailable: [] },
      scenario: { unitPriceSatang: "18000", unitCostSatang: "10000", salesQuantity: 1, revenueSatang: "18000", cogsSatang: "10000", grossProfitSatang: "8000", grossMargin: { numerator: "4", denominator: "9" }, remainingStock: null, completeness: "COMPLETE", unavailable: [] },
      delta: { revenueSatang: "-2000", revenueRelative: { numerator: "-1", denominator: "10" }, cogsSatang: "0", grossProfitSatang: "-2000", grossProfitRelative: { numerator: "-1", denominator: "5" }, grossMarginPercentagePoints: { numerator: "-50", denominator: "9" }, remainingStock: null },
    };
    const envelopeBase = { requestId: "26d02a7c-253d-49e7-b060-6d3076e0c4c4", schemaVersion: 1 };
    const currentComparison = {
      ...envelopeBase,
      modelVersion: CURRENT_MODEL_VERSION,
      inputSnapshot: comparisonInput,
      resultSnapshot: { ...comparisonResult, delta: { ...comparisonResult.delta, cogsRelative: null } },
    };
    expect(EvaluationEnvelopeSchema.safeParse(currentComparison).success).toBe(true);
    expect(EvaluationEnvelopeSchema.safeParse({ ...currentComparison, modelVersion: PREVIOUS_MODEL_VERSION }).success).toBe(true);
    expect(EvaluationEnvelopeSchema.safeParse({ ...currentComparison, resultSnapshot: comparisonResult }).success).toBe(false);
    expect(EvaluationEnvelopeSchema.safeParse({ ...currentComparison, modelVersion: LEGACY_MODEL_VERSION }).success).toBe(false);

    const feasibilityInput = {
      analysisType: "FEASIBILITY",
      context,
      unitPriceSatang: "20000",
      unitCostSatang: "10000",
      availableStock: 10,
      stockConstraint: "APPLICABLE",
      minimumRevenueSatang: null,
      minimumGrossProfitSatang: "50000",
    };
    const feasibilityResult = {
      analysisType: "FEASIBILITY",
      status: "FEASIBLE",
      completeness: "COMPLETE",
      bounds: { kind: "FINITE", minimum: "5", maximum: "10" },
      knownConstraints: ["MINIMUM_GROSS_PROFIT", "AVAILABLE_STOCK"],
      limitations: [],
      maxGrossProfitSatang: "100000",
      shortfallGrossProfitSatang: "0",
    };
    const currentFeasibility = { ...envelopeBase, modelVersion: CURRENT_MODEL_VERSION, inputSnapshot: feasibilityInput, resultSnapshot: feasibilityResult };
    expect(EvaluationEnvelopeSchema.safeParse(currentFeasibility).success).toBe(true);
    expect(EvaluationEnvelopeSchema.safeParse({ ...currentFeasibility, modelVersion: PREVIOUS_MODEL_VERSION }).success).toBe(true);
    expect(EvaluationEnvelopeSchema.safeParse({ ...currentFeasibility, inputSnapshot: { ...feasibilityInput, stockConstraint: undefined } }).success).toBe(true);
    expect(EvaluationEnvelopeSchema.safeParse({ ...currentFeasibility, resultSnapshot: { ...feasibilityResult, maxGrossProfitSatang: undefined } }).success).toBe(false);
    expect(EvaluationEnvelopeSchema.safeParse({ ...currentFeasibility, modelVersion: LEGACY_MODEL_VERSION }).success).toBe(false);
    expect(EvaluationEnvelopeSchema.safeParse({ ...currentFeasibility, modelVersion: LEGACY_MODEL_VERSION, inputSnapshot: feasibilityInput, resultSnapshot: { ...feasibilityResult, maxGrossProfitSatang: undefined, shortfallGrossProfitSatang: undefined } }).success).toBe(false);

    const recordBase = {
      id: "9d8c3e11-82de-420e-a34c-238c4d1cc1c4",
      saveRequestId: "26d02a7c-253d-49e7-b060-6d3076e0c4c4",
      title: null,
      schemaVersion: 1,
      createdAt: "2026-11-29T00:00:00.000Z",
    };
    expect(ExperimentDetailResponseSchema.safeParse({ ...recordBase, analysisType: "COMPARISON", modelVersion: CURRENT_MODEL_VERSION, inputSnapshot: comparisonInput, resultSnapshot: currentComparison.resultSnapshot }).success).toBe(true);
    expect(ExperimentDetailResponseSchema.safeParse({ ...recordBase, analysisType: "COMPARISON", modelVersion: CURRENT_MODEL_VERSION, inputSnapshot: comparisonInput, resultSnapshot: comparisonResult }).success).toBe(false);
    expect(ExperimentDetailResponseSchema.safeParse({ ...recordBase, analysisType: "COMPARISON", modelVersion: LEGACY_MODEL_VERSION, inputSnapshot: comparisonInput, resultSnapshot: currentComparison.resultSnapshot }).success).toBe(false);
    expect(ExperimentDetailResponseSchema.safeParse({ ...recordBase, analysisType: "FEASIBILITY", modelVersion: CURRENT_MODEL_VERSION, inputSnapshot: feasibilityInput, resultSnapshot: feasibilityResult }).success).toBe(true);
    expect(ExperimentDetailResponseSchema.safeParse({ ...recordBase, analysisType: "FEASIBILITY", modelVersion: PREVIOUS_MODEL_VERSION, inputSnapshot: feasibilityInput, resultSnapshot: feasibilityResult }).success).toBe(true);
    expect(ExperimentDetailResponseSchema.safeParse({ ...recordBase, analysisType: "FEASIBILITY", modelVersion: LEGACY_MODEL_VERSION, inputSnapshot: feasibilityInput, resultSnapshot: { ...feasibilityResult, maxGrossProfitSatang: undefined, shortfallGrossProfitSatang: undefined } }).success).toBe(false);
    expect(ExperimentDetailResponseSchema.safeParse({ ...recordBase, analysisType: "FEASIBILITY", modelVersion: "9.9.9", inputSnapshot: feasibilityInput, resultSnapshot: feasibilityResult }).success).toBe(false);
    expect(ExperimentDetailResponseSchema.safeParse({ ...recordBase, schemaVersion: 2, analysisType: "FEASIBILITY", modelVersion: CURRENT_MODEL_VERSION, inputSnapshot: feasibilityInput, resultSnapshot: feasibilityResult }).success).toBe(false);
    expect(ExperimentSummarySchema.safeParse({ ...recordBase, analysisType: "FEASIBILITY", modelVersion: "9.9.9" }).success).toBe(true);
    expect(ExperimentSummarySchema.safeParse({ ...recordBase, analysisType: "FEASIBILITY", schemaVersion: 2, modelVersion: CURRENT_MODEL_VERSION }).success).toBe(true);
  });

  it("keeps saved detail separate from bounded history summaries", () => {
    const inputSnapshot = {
      analysisType: "ANALYSIS",
      context: {
        currency: "THB",
        taxBasis: "EX_VAT",
        horizonDays: 30,
        productLabel: null,
        source: "MANUAL",
        quantityEvidence: "ASSUMPTION",
      },
      unitPriceSatang: "20000",
      unitCostSatang: "13000",
      salesQuantity: 1,
      availableStock: null,
    };
    const resultSnapshot = {
      analysisType: "ANALYSIS",
      result: {
        unitPriceSatang: "20000",
        unitCostSatang: "13000",
        salesQuantity: 1,
        revenueSatang: "20000",
        cogsSatang: "13000",
        grossProfitSatang: "7000",
        grossMargin: { numerator: "7", denominator: "20" },
        remainingStock: null,
        completeness: "COMPLETE",
        unavailable: [],
      },
    };
    const summary = {
      id: "9d8c3e11-82de-420e-a34c-238c4d1cc1c4",
      saveRequestId: "26d02a7c-253d-49e7-b060-6d3076e0c4c4",
      title: null,
      analysisType: "ANALYSIS",
      modelVersion: "1.0.0",
      schemaVersion: 1,
      createdAt: "2026-11-29T00:00:00.000Z",
    };
    expect(HistoryResponseSchema.safeParse({ items: [summary], nextCursor: null }).success).toBe(true);
    expect(HistoryResponseSchema.safeParse({ items: [{ ...summary, inputSnapshot: {} }], nextCursor: null }).success).toBe(false);
    const detail = { ...summary, inputSnapshot, resultSnapshot };
    expect(ExperimentDetailResponseSchema.safeParse(detail).success).toBe(true);
    expect(ExperimentDetailResponseSchema.parse({ ...detail, title: "  Saved run  " }).title).toBe("Saved run");
    expect(ExperimentDetailResponseSchema.safeParse({ ...detail, title: " " }).success).toBe(false);
    expect(ExperimentDetailResponseSchema.safeParse({ ...detail, title: "x".repeat(121) }).success).toBe(false);
    expect(ExperimentDetailResponseSchema.safeParse({ ...summary, inputSnapshot, resultSnapshot: { ...resultSnapshot, analysisType: "COMPARISON" } }).success).toBe(false);

    const mismatchedRecord = ExperimentDetailResponseSchema.safeParse({
      ...summary,
      analysisType: "COMPARISON",
      inputSnapshot,
      resultSnapshot,
    });
    expect(mismatchedRecord.success).toBe(false);
    if (!mismatchedRecord.success) {
      expect(mismatchedRecord.error.issues.map((issue) => issue.path)).toContainEqual(["inputSnapshot", "analysisType"]);
      expect(mismatchedRecord.error.issues.map((issue) => issue.path)).toContainEqual(["resultSnapshot", "analysisType"]);
    }
  });

  it("normalizes non-null saved titles and rejects blank or overlong titles", () => {
    const summary = {
      id: "9d8c3e11-82de-420e-a34c-238c4d1cc1c4",
      saveRequestId: "26d02a7c-253d-49e7-b060-6d3076e0c4c4",
      title: "  Review margin  ",
      analysisType: "ANALYSIS",
      modelVersion: "1.0.0",
      schemaVersion: 1,
      createdAt: "2026-11-29T00:00:00.000Z",
    };
    expect(ExperimentSummarySchema.parse(summary).title).toBe("Review margin");
    expect(ExperimentSummarySchema.parse({ ...summary, title: null }).title).toBeNull();
    expect(ExperimentSummarySchema.safeParse({ ...summary, title: "   " }).success).toBe(false);
    expect(ExperimentSummarySchema.safeParse({ ...summary, title: "x".repeat(121) }).success).toBe(false);
  });

  it("bounds save titles and requires a versioned evaluation envelope", () => {
    const input = {
      analysisType: "ANALYSIS" as const,
      context: {
        currency: "THB" as const,
        taxBasis: "EX_VAT" as const,
        horizonDays: 30,
        productLabel: null,
        source: "MANUAL" as const,
        quantityEvidence: "ASSUMPTION" as const,
      },
      unitPriceSatang: "20000",
      unitCostSatang: "13000",
      salesQuantity: 1,
      availableStock: null,
    };
    const request = {
      saveRequestId: "26d02a7c-253d-49e7-b060-6d3076e0c4c4",
      title: "x".repeat(120),
      evaluation: {
        requestId: "26d02a7c-253d-49e7-b060-6d3076e0c4c4",
        modelVersion: "1.0.0",
        schemaVersion: 1,
        inputSnapshot: input,
        resultSnapshot: {
          analysisType: "ANALYSIS",
          result: {
            unitPriceSatang: "20000",
            unitCostSatang: "13000",
            salesQuantity: 1,
            revenueSatang: "20000",
            cogsSatang: "13000",
            grossProfitSatang: "7000",
            grossMargin: { numerator: "7", denominator: "20" },
            remainingStock: null,
            completeness: "COMPLETE",
            unavailable: [],
          },
        },
      },
    };
    expect(SaveRequestSchema.safeParse(request).success).toBe(true);
    expect(SaveRequestSchema.safeParse({ ...request, title: ` ${"x".repeat(121)} ` }).success).toBe(false);
    expect(SaveRequestSchema.safeParse({ ...request, title: "   " }).success).toBe(false);
    expect(SaveRequestSchema.safeParse({ ...request, evaluation: { ...request.evaluation, schemaVersion: 2 } }).success).toBe(false);
  });
});
