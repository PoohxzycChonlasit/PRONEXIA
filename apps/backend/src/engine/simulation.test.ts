import { describe, expect, it } from "vitest";
import { ComparisonInputSchema, EvaluationInputSchema, type EvaluationInput } from "@pronexia/contracts";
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
): EvaluationInput {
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

describe("deterministic financial engine", () => {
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
    expect(result.delta.grossProfitSatang).toBe("-1000000");
    expect(result.delta.grossMarginPercentagePoints).toEqual({ numerator: "-13", denominator: "180" });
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

  it("does not call selling all stock the maximum when each unit loses money", () => {
    const result = evaluate(feasibility(10_000n, 10_500n, 10, null, null));
    if (result.analysisType !== "FEASIBILITY") throw new Error("Expected feasibility result");
    expect(result.status).toBe("NOT_EVALUATED");
    const targeted = evaluate(feasibility(10_000n, 10_500n, 10, null, -500n));
    if (targeted.analysisType !== "FEASIBILITY") throw new Error("Expected feasibility result");
    expect(targeted.status).toBe("FEASIBLE");
    expect(targeted.bounds).toEqual({ kind: "FINITE", minimum: "0", maximum: "1" });
  });

  it("proves zero-price revenue targets impossible and keeps huge bounds as strings", () => {
    const zeroPrice = evaluate(feasibility(0n, null, null, 1n, null));
    if (zeroPrice.analysisType !== "FEASIBILITY") throw new Error("Expected feasibility result");
    expect(zeroPrice.status).toBe("INFEASIBLE");

    const huge = evaluate(feasibility(1n, null, null, null, 10n ** 21n));
    if (huge.analysisType !== "FEASIBILITY") throw new Error("Expected feasibility result");
    expect(huge.status).toBe("NOT_EVALUATED");
    expect(huge.bounds).toEqual({ kind: "UNKNOWN", minimum: "1000000000000000000000", maximum: null });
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
