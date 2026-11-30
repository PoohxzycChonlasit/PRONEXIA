import { describe, expect, it } from "vitest";
import {
  CURRENT_MODEL_VERSION,
  EvaluationEnvelopeSchema,
  ExperimentRecordSchema,
  SensitivityInputSchema,
  isAnalysisTypeSupportedInModelVersion,
  type SensitivityInput,
  type SensitivityResult,
} from "@pronexia/contracts";
import { evaluate } from "./simulation.js";

const BASE_CONTEXT = {
  currency: "THB" as const,
  taxBasis: "EX_VAT" as const,
  horizonDays: 30,
  productLabel: "F10 Synthetic Tee",
  source: "DEMO" as const,
  quantityEvidence: "ASSUMPTION" as const,
};

const BASE_BASELINE = {
  unitPriceSatang: "200000",
  unitCostSatang: "130000",
  salesQuantity: 100,
  availableStock: { units: 150, compatible: true },
};

describe("F10 Sensitivity Analysis — Reference Oracles & Boundaries", () => {
  it("AC01/AC02: matches exact UNIT_PRICE reference oracle", () => {
    const input: SensitivityInput = {
      analysisType: "SENSITIVITY",
      context: BASE_CONTEXT,
      baseline: BASE_BASELINE,
      sweep: { axis: "UNIT_PRICE", valuesSatang: ["150000", "200000", "250000"] },
      minimumGrossProfitSatang: "7000000",
    };
    expect(SensitivityInputSchema.safeParse(input).success).toBe(true);

    const res = evaluate(input) as SensitivityResult;
    expect(res.analysisType).toBe("SENSITIVITY");
    expect(res.axis).toBe("UNIT_PRICE");
    expect(res.baselineIndex).toBe(1);
    expect(res.points.map((p) => p.result.grossProfitSatang)).toEqual(["2000000", "7000000", "12000000"]);
    expect(res.points.map((p) => p.result.grossMargin)).toEqual([
      { numerator: "2", denominator: "15" },
      { numerator: "7", denominator: "20" },
      { numerator: "12", denominator: "25" },
    ]);
    expect(res.points.map((p) => p.deltaGrossProfitSatang)).toEqual(["-5000000", "0", "5000000"]);
    expect(res.points.map((p) => p.deltaMarginPercentagePoints)).toEqual([
      { numerator: "-65", denominator: "3" },
      { numerator: "0", denominator: "1" },
      { numerator: "13", denominator: "1" },
    ]);
    expect(res.points.map((p) => p.targetHeadroomSatang)).toEqual(["-5000000", "0", "5000000"]);
    expect(res.points.map((p) => p.targetStatus)).toEqual(["NOT_MET", "MET", "MET"]);
  });

  it("AC01/AC02: matches exact UNIT_COST reference oracle", () => {
    const input: SensitivityInput = {
      analysisType: "SENSITIVITY",
      context: BASE_CONTEXT,
      baseline: BASE_BASELINE,
      sweep: { axis: "UNIT_COST", valuesSatang: ["100000", "130000", "210000"] },
      minimumGrossProfitSatang: "7000000",
    };
    const res = evaluate(input) as SensitivityResult;
    expect(res.baselineIndex).toBe(1);
    expect(res.points.map((p) => p.result.grossProfitSatang)).toEqual(["10000000", "7000000", "-1000000"]);
    expect(res.points.map((p) => p.result.grossMargin)).toEqual([
      { numerator: "1", denominator: "2" },
      { numerator: "7", denominator: "20" },
      { numerator: "-1", denominator: "20" },
    ]);
    expect(res.points.map((p) => p.deltaGrossProfitSatang)).toEqual(["3000000", "0", "-8000000"]);
    expect(res.points.map((p) => p.deltaMarginPercentagePoints)).toEqual([
      { numerator: "15", denominator: "1" },
      { numerator: "0", denominator: "1" },
      { numerator: "-40", denominator: "1" },
    ]);
    expect(res.points.map((p) => p.targetHeadroomSatang)).toEqual(["3000000", "0", "-8000000"]);
    expect(res.points.map((p) => p.targetStatus)).toEqual(["MET", "MET", "NOT_MET"]);
  });

  it("AC01/AC02: matches exact SALES_QUANTITY reference oracle including zero quantity", () => {
    const input: SensitivityInput = {
      analysisType: "SENSITIVITY",
      context: BASE_CONTEXT,
      baseline: BASE_BASELINE,
      sweep: { axis: "SALES_QUANTITY", values: [0, 100, 150] },
      minimumGrossProfitSatang: "0",
    };
    const res = evaluate(input) as SensitivityResult;
    expect(res.baselineIndex).toBe(1);
    expect(res.points.map((p) => p.result.grossProfitSatang)).toEqual(["0", "7000000", "10500000"]);
    expect(res.points[0].result.grossMargin).toBeNull();
    expect(res.points[0].deltaMarginPercentagePoints).toBeNull();
    expect(res.points[1].deltaMarginPercentagePoints).toEqual({ numerator: "0", denominator: "1" });
    expect(res.points[2].deltaMarginPercentagePoints).toEqual({ numerator: "0", denominator: "1" });
    expect(res.points.map((p) => p.targetStatus)).toEqual(["MET", "MET", "MET"]);
  });

  it("AC03: handles null target, negative target, zero price, and unknown stock", () => {
    const input: SensitivityInput = {
      analysisType: "SENSITIVITY",
      context: BASE_CONTEXT,
      baseline: { unitPriceSatang: "0", unitCostSatang: "130000", salesQuantity: 10, availableStock: null },
      sweep: { axis: "UNIT_PRICE", valuesSatang: ["0", "100000", "200000"] },
      minimumGrossProfitSatang: null,
    };
    const res = evaluate(input) as SensitivityResult;
    expect(res.points[0].result.grossProfitSatang).toBe("-1300000");
    expect(res.points[0].result.grossMargin).toBeNull();
    expect(res.points.every((p) => p.targetStatus === "NOT_SELECTED" && p.targetHeadroomSatang === null)).toBe(true);
    expect(res.limitations.some((l) => l.includes("unknown"))).toBe(true);
  });

  it("AC03: rejects unsorted, duplicate, missing-baseline, out-of-stock, and wrong-length sweeps", () => {
    const unsorted = {
      analysisType: "SENSITIVITY",
      context: BASE_CONTEXT,
      baseline: BASE_BASELINE,
      sweep: { axis: "UNIT_PRICE", valuesSatang: ["200000", "150000", "250000"] },
      minimumGrossProfitSatang: null,
    };
    expect(SensitivityInputSchema.safeParse(unsorted).success).toBe(false);

    const duplicate = {
      ...unsorted,
      sweep: { axis: "UNIT_PRICE", valuesSatang: ["150000", "200000", "200000"] },
    };
    expect(SensitivityInputSchema.safeParse(duplicate).success).toBe(false);

    const missingBaseline = {
      ...unsorted,
      sweep: { axis: "UNIT_PRICE", valuesSatang: ["150000", "180000", "250000"] },
    };
    expect(SensitivityInputSchema.safeParse(missingBaseline).success).toBe(false);

    const outOfStock = {
      ...unsorted,
      sweep: { axis: "SALES_QUANTITY", values: [50, 100, 151] },
    };
    expect(SensitivityInputSchema.safeParse(outOfStock).success).toBe(false);

    const tooFew = {
      ...unsorted,
      sweep: { axis: "UNIT_PRICE", valuesSatang: ["150000", "200000"] },
    };
    expect(SensitivityInputSchema.safeParse(tooFew).success).toBe(false);
  });

  it("AC04/AC05: enforces exact 1.0.0-1.3.0 version compatibility matrix and rejects unknown versions", () => {
    expect(CURRENT_MODEL_VERSION).toBe("1.3.0");
    expect(isAnalysisTypeSupportedInModelVersion("1.0.0", "INVERSE_PRICING")).toBe(false);
    expect(isAnalysisTypeSupportedInModelVersion("1.1.0", "INVERSE_PRICING")).toBe(false);
    expect(isAnalysisTypeSupportedInModelVersion("1.2.0", "INVERSE_PRICING")).toBe(true);
    expect(isAnalysisTypeSupportedInModelVersion("1.3.0", "INVERSE_PRICING")).toBe(true);
    expect(isAnalysisTypeSupportedInModelVersion("1.2.0", "SENSITIVITY")).toBe(false);
    expect(isAnalysisTypeSupportedInModelVersion("1.3.0", "SENSITIVITY")).toBe(true);
    expect(isAnalysisTypeSupportedInModelVersion("9.9.9", "ANALYSIS")).toBe(false);

    const input: SensitivityInput = {
      analysisType: "SENSITIVITY",
      context: BASE_CONTEXT,
      baseline: BASE_BASELINE,
      sweep: { axis: "UNIT_PRICE", valuesSatang: ["150000", "200000", "250000"] },
      minimumGrossProfitSatang: "7000000",
    };
    const result = evaluate(input);
    const valid130 = EvaluationEnvelopeSchema.safeParse({
      requestId: "11111111-1111-4111-8111-111111111111",
      modelVersion: "1.3.0",
      schemaVersion: 1,
      inputSnapshot: input,
      resultSnapshot: result,
    });
    expect(valid130.success).toBe(true);

    const invalid120 = EvaluationEnvelopeSchema.safeParse({
      requestId: "11111111-1111-4111-8111-111111111111",
      modelVersion: "1.2.0",
      schemaVersion: 1,
      inputSnapshot: input,
      resultSnapshot: result,
    });
    expect(invalid120.success).toBe(false);

    // Literal frozen 1.2.0 INVERSE_PRICING record remains readable under 1.3.0
    const ipInput = {
      analysisType: "INVERSE_PRICING" as const,
      context: BASE_CONTEXT,
      salesQuantity: 100,
      unitCostSatang: "130000",
      minimumGrossProfitSatang: "7000000",
    };
    const ipResult = evaluate(ipInput);
    const frozen120Record = ExperimentRecordSchema.safeParse({
      id: "22222222-2222-4222-8222-222222222222",
      saveRequestId: "33333333-3333-4333-8333-333333333333",
      title: "Frozen 1.2.0 F09",
      analysisType: "INVERSE_PRICING",
      modelVersion: "1.2.0",
      schemaVersion: 1,
      inputSnapshot: ipInput,
      resultSnapshot: ipResult,
      createdAt: "2026-11-30T00:00:00.000Z",
    });
    expect(frozen120Record.success).toBe(true);
  });

  it("AC07: worst-case 21-point payload stays well within 128 KiB request and 256 KiB response limits", () => {
    const valuesSatang = Array.from({ length: 21 }, (_, i) => String(100000 + i * 10000));
    const input: SensitivityInput = {
      analysisType: "SENSITIVITY",
      context: { ...BASE_CONTEXT, productLabel: "A".repeat(120) },
      baseline: { ...BASE_BASELINE, unitPriceSatang: valuesSatang[10] },
      sweep: { axis: "UNIT_PRICE", valuesSatang },
      minimumGrossProfitSatang: "7000000",
    };
    const result = evaluate(input);
    const reqBytes = Buffer.byteLength(JSON.stringify({ requestId: "11111111-1111-4111-8111-111111111111", input }), "utf8");
    const resBytes = Buffer.byteLength(
      JSON.stringify({
        requestId: "11111111-1111-4111-8111-111111111111",
        modelVersion: "1.3.0",
        schemaVersion: 1,
        inputSnapshot: input,
        resultSnapshot: result,
      }),
      "utf8",
    );
    expect(reqBytes).toBeLessThan(128 * 1024);
    expect(resBytes).toBeLessThan(256 * 1024);
  });
});
