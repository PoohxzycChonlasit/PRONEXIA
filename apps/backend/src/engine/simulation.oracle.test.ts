import { describe, expect, it } from "vitest";
import { evaluate } from "./simulation.js";

const baseContext = {
  currency: "THB" as const,
  taxBasis: "EX_VAT" as const,
  horizonDays: 30,
  productLabel: "SSD 1TB NVMe",
  source: "MANUAL" as const,
  quantityEvidence: "ASSUMPTION" as const,
};

describe("Core Simulation Acceptance & Brute-Force Oracle", () => {
  it("verifies SSD comparison acceptance case", () => {
    const res = evaluate({
      analysisType: "COMPARISON",
      context: baseContext,
      baseline: {
        unitPriceSatang: "200000",
        unitCostSatang: "130000",
        salesQuantity: 100,
        availableStock: { units: 150, compatible: true },
      },
      scenario: {
        pricing: { type: "DIRECT", unitPriceSatang: "180000" },
        unitCostSatang: "130000",
        salesQuantity: 120,
        availableStock: { units: 150, compatible: true },
      },
    });
    expect(res.analysisType).toBe("COMPARISON");
    if (res.analysisType !== "COMPARISON") return;
    expect(res.baseline.grossProfitSatang).toBe("7000000");
    expect(res.scenario.grossProfitSatang).toBe("6000000");
    expect(res.delta.grossProfitRelative).toEqual({ numerator: "-1", denominator: "7" });
    expect(res.scenario.grossMargin).toEqual({ numerator: "5", denominator: "18" });
    expect(res.delta.grossMarginPercentagePoints).toEqual({ numerator: "-65", denominator: "9" });
  });

  it("verifies target feasibility acceptance case [140, 150]", () => {
    const res = evaluate({
      analysisType: "FEASIBILITY",
      context: baseContext,
      unitPriceSatang: "180000",
      unitCostSatang: "130000",
      availableStock: 150,
      minimumRevenueSatang: null,
      minimumGrossProfitSatang: "7000000",
    });
    expect(res.analysisType).toBe("FEASIBILITY");
    if (res.analysisType !== "FEASIBILITY") return;
    expect(res.status).toBe("FEASIBLE");
    expect(res.bounds).toEqual({ kind: "FINITE", minimum: "140", maximum: "150" });
  });

  it("verifies fashion & apparel hoodie reference case", () => {
    const res = evaluate({
      analysisType: "ANALYSIS",
      context: { ...baseContext, productLabel: "Heavyweight Cotton Hoodie" },
      unitPriceSatang: "149000",
      unitCostSatang: "69000",
      salesQuantity: 50,
      availableStock: { units: 80, compatible: true },
    });
    expect(res.analysisType).toBe("ANALYSIS");
    if (res.analysisType !== "ANALYSIS") return;
    expect(res.result.revenueSatang).toBe("7450000");
    expect(res.result.cogsSatang).toBe("3450000");
    expect(res.result.grossProfitSatang).toBe("4000000");
    expect(res.result.grossMargin).toEqual({ numerator: "80", denominator: "149" });
  });

  it("matches brute-force oracle over bounded domain", () => {
    const prices = [100n, 200n, 500n];
    const costs = [50n, 200n, 300n]; // positive, zero-margin, negative contribution
    const stocks = [0, 5, 10];
    const minRevs = [null, 0n, 400n];
    const minProfits = [null, -200n, 0n, 300n];

    for (const p of prices) {
      for (const c of costs) {
        for (const s of stocks) {
          for (const mr of minRevs) {
            for (const mp of minProfits) {
              const res = evaluate({
                analysisType: "FEASIBILITY",
                context: baseContext,
                unitPriceSatang: p.toString(),
                unitCostSatang: c.toString(),
                availableStock: s,
                minimumRevenueSatang: mr !== null ? mr.toString() : null,
                minimumGrossProfitSatang: mp !== null ? mp.toString() : null,
              });
              if (res.analysisType !== "FEASIBILITY") continue;
              if (mr === null && mp === null) {
                expect(res.status).toBe("NOT_EVALUATED");
                continue;
              }
              const validQs: number[] = [];
              for (let q = 0; q <= s; q++) {
                const rev = BigInt(q) * p;
                const prof = BigInt(q) * (p - c);
                if ((mr === null || rev >= mr) && (mp === null || prof >= mp)) {
                  validQs.push(q);
                }
              }
              if (validQs.length === 0) {
                expect(res.status).toBe("INFEASIBLE");
              } else {
                expect(res.status).toBe("FEASIBLE");
                expect(res.bounds).toEqual({
                  kind: "FINITE",
                  minimum: String(validQs[0]),
                  maximum: String(validQs[validQs.length - 1]),
                });
              }
            }
          }
        }
      }
    }
  });
});
