import { describe, expect, it } from "vitest";
import type { InversePricingInput } from "@pronexia/contracts";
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

  it("matches the independent 188334-satang inverse-pricing reference boundary", () => {
    const cost = 130_000n;
    const quantity = 120n;
    const target = 7_000_000n;
    let firstSatisfyingPrice: bigint | null = null;

    for (let price = 0n; price <= 250_000n; price += 1n) {
      const grossProfit = quantity * (price - cost);
      if (grossProfit >= target) {
        firstSatisfyingPrice = price;
        break;
      }
    }

    expect(firstSatisfyingPrice).toBe(188_334n);
    const revenue = firstSatisfyingPrice! * quantity;
    const cogs = cost * quantity;
    const grossProfit = revenue - cogs;
    const previousGrossProfit = quantity * (firstSatisfyingPrice! - 1n - cost);
    expect(revenue).toBe(22_600_080n);
    expect(cogs).toBe(15_600_000n);
    expect(grossProfit).toBe(7_000_080n);
    expect(previousGrossProfit).toBe(6_999_960n);
    expect(previousGrossProfit).toBeLessThan(target);

    const result = evaluate({
      analysisType: "INVERSE_PRICING",
      context: baseContext,
      salesQuantity: Number(quantity),
      unitCostSatang: cost.toString(),
      minimumGrossProfitSatang: target.toString(),
      minimumUnitPriceSatang: null,
      maximumUnitPriceSatang: null,
    });
    if (result.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");
    expect(result.minimumRequiredUnitPriceSatang).toBe("188334");
    expect(result.recommendedUnitPriceSatang).toBe("188334");
    expect(result.result?.revenueSatang).toBe("22600080");
    expect(result.result?.cogsSatang).toBe("15600000");
    expect(result.result?.grossProfitSatang).toBe("7000080");
    expect(result.grossProfitSurplusSatang).toBe("80");
    expect(result.grossProfitShortfallSatang).toBe("0");
  });

  it("matches a fixed-seed bounded-price oracle for inverse pricing", () => {
    let seed = 0x5eed1234;
    const nextInteger = (maximum: number) => {
      seed = (Math.imul(seed, 1_664_525) + 1_013_904_223) >>> 0;
      return seed % (maximum + 1);
    };

    for (let trial = 0; trial < 240; trial += 1) {
      const quantity = nextInteger(5);
      const cost = nextInteger(10);
      const target = BigInt(nextInteger(100) - 30);
      const minimumPrice = nextInteger(8);
      const maximumPrice = minimumPrice + nextInteger(8 - minimumPrice);
      const input = {
        analysisType: "INVERSE_PRICING",
        context: baseContext,
        salesQuantity: quantity,
        unitCostSatang: String(cost),
        minimumGrossProfitSatang: String(target),
        minimumUnitPriceSatang: String(minimumPrice),
        maximumUnitPriceSatang: String(maximumPrice),
      } as InversePricingInput;
      const result = evaluate(input);
      if (result.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing result");

      const satisfyingPrices: number[] = [];
      for (let price = minimumPrice; price <= maximumPrice; price += 1) {
        const grossProfit = BigInt(quantity) * (BigInt(price) - BigInt(cost));
        if (grossProfit >= target) satisfyingPrices.push(price);
      }
      const businessFeasible = satisfyingPrices.length > 0;
      const label = JSON.stringify({ trial, quantity, cost, target: target.toString(), minimumPrice, maximumPrice });
      expect(result.businessFeasible, label).toBe(businessFeasible);
      expect(result.supportedFeasible, label).toBe(businessFeasible);

      if (businessFeasible) {
        expect(result.businessPriceInterval.kind, label).toBe("FINITE");
        if (result.businessPriceInterval.kind === "FINITE") {
          expect(result.businessPriceInterval.minimum.satang, label).toBe(String(satisfyingPrices[0]));
          expect(result.businessPriceInterval.maximum.satang, label).toBe(String(satisfyingPrices[satisfyingPrices.length - 1]));
        }
        expect(result.supportedPriceInterval.kind, label).toBe("FINITE");
        if (result.supportedPriceInterval.kind === "FINITE") {
          expect(result.supportedPriceInterval.minimum.satang, label).toBe(String(satisfyingPrices[0]));
          expect(result.supportedPriceInterval.maximum.satang, label).toBe(String(satisfyingPrices[satisfyingPrices.length - 1]));
        }
      } else {
        expect(result.businessPriceInterval.kind, label).toBe("EMPTY");
        expect(result.supportedPriceInterval.kind, label).toBe("EMPTY");
      }

      if (businessFeasible) {
        expect(result.status, label).toBe("FEASIBLE");
        if (quantity === 0) {
          expect(result.recommendedUnitPriceSatang, label).toBeNull();
        } else {
          expect(result.recommendedUnitPriceSatang, label).toBe(String(satisfyingPrices[0]));
          expect(result.result?.grossProfitSatang, label).toBe(String(BigInt(quantity) * (BigInt(satisfyingPrices[0]!) - BigInt(cost))));
        }
      } else {
        expect(result.status, label).toBe("INFEASIBLE");
        expect(result.recommendedUnitPriceSatang, label).toBeNull();
      }

      if (quantity === 0) {
        expect(result.minimumRequiredUnitPriceSatang, label).toBeNull();
      } else {
        let enumeratedThreshold: number | null = null;
        for (let price = -100; price <= 100; price += 1) {
          if (BigInt(quantity) * (BigInt(price) - BigInt(cost)) >= target) {
            enumeratedThreshold = price;
            break;
          }
        }
        expect(enumeratedThreshold, label).not.toBeNull();
        expect(result.minimumRequiredUnitPriceSatang, label).toBe(String(enumeratedThreshold));
      }
    }
  });
});
