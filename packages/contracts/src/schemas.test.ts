import { describe, expect, it } from "vitest";
import { canonicalJson, saveIntentMatchesRecord } from "./save-intent.js";
import { CURRENT_MODEL_VERSION, EvaluationEnvelopeSchema, EvaluationInputSchema, ExperimentDetailResponseSchema, ExperimentSummarySchema, HistoryResponseSchema, LEGACY_MODEL_VERSION, NonNegativeMoneySchema, RatioSchema, SaveRequestSchema } from "./schemas.js";

describe("shared wire contracts", () => {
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
