import { describe, expect, it } from "vitest";
import { evaluate } from "../../../../backend/src/engine/simulation.js";
import {
  HOME_LIVING_ENGINE_SNAPSHOTS,
  HOME_LIVING_SCENARIOS,
  LIVING_FIXED_PARAMS,
  LIVING_MOTION_PRESETS,
} from "./model/home-living-scenarios.js";

const context = {
  currency: "THB",
  taxBasis: "EX_VAT",
  horizonDays: 30,
  productLabel: "Synthetic Home fixture",
  source: "DEMO",
  quantityEvidence: "ASSUMPTION",
} as const;

const availableStock = { units: LIVING_FIXED_PARAMS.availableStock, compatible: true } as const;

const expectedPresentation = {
  baseline: { grossMarginLabel: "35.00%", requiredPriceLabel: "฿2,000", sensitivityLabel: "+฿10k" },
  promotion: { grossMarginLabel: "27.78%", requiredPriceLabel: "฿1,883.34", sensitivityLabel: "+฿12k" },
  "higher-price": { grossMarginLabel: "40.91%", requiredPriceLabel: "฿2,175", sensitivityLabel: "+฿8k" },
  "discount-sellout": { grossMarginLabel: "23.53%", requiredPriceLabel: "฿1,766.67", sensitivityLabel: "+฿15k" },
  "premium-price": { grossMarginLabel: "48.00%", requiredPriceLabel: "฿2,466.67", sensitivityLabel: "+฿6k" },
  "unit-breakeven": { grossMarginLabel: "0.00%", requiredPriceLabel: "฿2,000", sensitivityLabel: "+฿10k" },
  "negative-profit": { grossMarginLabel: "−8.33%", requiredPriceLabel: "฿2,000", sensitivityLabel: "+฿10k" },
  "low-volume": { grossMarginLabel: "35.00%", requiredPriceLabel: "฿2,700", sensitivityLabel: "+฿5k" },
  "full-stock": { grossMarginLabel: "35.00%", requiredPriceLabel: "฿1,766.67", sensitivityLabel: "+฿15k" },
  "zero-sales": { grossMarginLabel: "ไม่นิยาม", requiredPriceLabel: "เป็นไปไม่ได้", sensitivityLabel: "฿0" },
} as const;

describe("Home Living Intelligence engine-backed reference scenarios", () => {
  it("preserves the accepted ten scenarios and existing motion timing", () => {
    expect(HOME_LIVING_SCENARIOS).toHaveLength(10);
    expect(HOME_LIVING_ENGINE_SNAPSHOTS.map(({ id }) => id)).toEqual([
      "baseline",
      "promotion",
      "higher-price",
      "discount-sellout",
      "premium-price",
      "unit-breakeven",
      "negative-profit",
      "low-volume",
      "full-stock",
      "zero-sales",
    ]);
    expect(LIVING_MOTION_PRESETS).toMatchObject({
      scenarioDurationMs: 5000,
      dataTransitionMs: 800,
      holdDurationMs: 4200,
      fullCycleMs: 50000,
    });
  });

  it("matches every displayed financial and decision snapshot to the existing backend engine", () => {
    for (const snapshot of HOME_LIVING_ENGINE_SNAPSHOTS) {
      const price = snapshot.unitPriceSatang;
      const analysis = evaluate({
        analysisType: "ANALYSIS",
        context,
        unitPriceSatang: price,
        unitCostSatang: LIVING_FIXED_PARAMS.unitCostSatang,
        salesQuantity: snapshot.salesQuantity,
        availableStock,
      });
      expect(analysis).toMatchObject({ analysisType: "ANALYSIS", result: snapshot.engine.analysis });

      const feasibility = evaluate({
        analysisType: "FEASIBILITY",
        context,
        unitPriceSatang: price,
        unitCostSatang: LIVING_FIXED_PARAMS.unitCostSatang,
        availableStock: LIVING_FIXED_PARAMS.availableStock,
        minimumRevenueSatang: null,
        minimumGrossProfitSatang: LIVING_FIXED_PARAMS.targetProfitSatang,
      });
      expect(feasibility).toMatchObject({
        analysisType: "FEASIBILITY",
        status: snapshot.engine.feasibility.status,
        bounds: snapshot.engine.feasibility.bounds,
      });

      const inversePricing = evaluate({
        analysisType: "INVERSE_PRICING",
        context,
        salesQuantity: snapshot.salesQuantity,
        unitCostSatang: LIVING_FIXED_PARAMS.unitCostSatang,
        minimumGrossProfitSatang: LIVING_FIXED_PARAMS.targetProfitSatang,
        minimumUnitPriceSatang: null,
        maximumUnitPriceSatang: null,
      });
      expect(inversePricing).toMatchObject({
        analysisType: "INVERSE_PRICING",
        status: snapshot.engine.inversePricing.status,
        minimumRequiredUnitPriceSatang: snapshot.engine.inversePricing.minimumRequiredUnitPriceSatang,
      });

      const comparison = evaluate({
        analysisType: "COMPARISON",
        context,
        baseline: {
          unitPriceSatang: "200000",
          unitCostSatang: LIVING_FIXED_PARAMS.unitCostSatang,
          salesQuantity: 100,
          availableStock,
        },
        scenario: {
          pricing: { type: "DIRECT", unitPriceSatang: price },
          unitCostSatang: LIVING_FIXED_PARAMS.unitCostSatang,
          salesQuantity: snapshot.salesQuantity,
          availableStock,
        },
      });
      if (comparison.analysisType !== "COMPARISON") throw new Error("Expected comparison output");
      expect(comparison.delta.grossProfitSatang).toBe(snapshot.engine.comparisonDeltaGrossProfitSatang);

      const priceThb = Number(BigInt(price) / 100n);
      const sensitivity = evaluate({
        analysisType: "SENSITIVITY",
        context,
        baseline: {
          unitPriceSatang: price,
          unitCostSatang: LIVING_FIXED_PARAMS.unitCostSatang,
          salesQuantity: snapshot.salesQuantity,
          availableStock,
        },
        sweep: {
          axis: "UNIT_PRICE",
          valuesSatang: [String((priceThb - 100) * 100), price, String((priceThb + 100) * 100)],
        },
        minimumGrossProfitSatang: LIVING_FIXED_PARAMS.targetProfitSatang,
      });
      if (sensitivity.analysisType !== "SENSITIVITY") throw new Error("Expected sensitivity output");
      expect(sensitivity.points[2]?.deltaGrossProfitSatang).toBe(snapshot.engine.sensitivityDeltaGrossProfitSatang);

      const view = HOME_LIVING_SCENARIOS.find(({ id }) => id === snapshot.id);
      expect(view).toBeDefined();
      expect(view).toMatchObject({
        unitPriceThb: priceThb,
        salesQuantity: snapshot.salesQuantity,
        revenueThb: Number(BigInt(snapshot.engine.analysis.revenueSatang) / 100n),
        cogsThb: Number(BigInt(snapshot.engine.analysis.cogsSatang) / 100n),
        grossProfitThb: Number(BigInt(snapshot.engine.analysis.grossProfitSatang) / 100n),
        grossMarginPct: snapshot.engine.analysis.grossMargin === null
          ? null
          : Number(BigInt(snapshot.engine.analysis.grossMargin.numerator)) * 100 /
            Number(BigInt(snapshot.engine.analysis.grossMargin.denominator)),
        grossMarginLabel: expectedPresentation[snapshot.id as keyof typeof expectedPresentation].grossMarginLabel,
        profitDeltaVsBaselineThb: Number(BigInt(snapshot.engine.comparisonDeltaGrossProfitSatang) / 100n),
        sensitivityPer100Thb: Number(BigInt(snapshot.engine.sensitivityDeltaGrossProfitSatang) / 100n),
        sensitivityLabel: expectedPresentation[snapshot.id as keyof typeof expectedPresentation].sensitivityLabel,
        requiredPrice: snapshot.engine.inversePricing.minimumRequiredUnitPriceSatang === null
          ? { status: "INFEASIBLE", label: expectedPresentation[snapshot.id as keyof typeof expectedPresentation].requiredPriceLabel }
          : {
              status: "FEASIBLE",
              minPriceSatang: snapshot.engine.inversePricing.minimumRequiredUnitPriceSatang,
              minPriceThb: Number(BigInt(snapshot.engine.inversePricing.minimumRequiredUnitPriceSatang)) / 100,
              label: expectedPresentation[snapshot.id as keyof typeof expectedPresentation].requiredPriceLabel,
            },
        feasibility: snapshot.engine.feasibility.status === "FEASIBLE"
          ? {
              status: "FEASIBLE",
              minQuantity: Number(BigInt(snapshot.engine.feasibility.bounds.kind === "FINITE" ? snapshot.engine.feasibility.bounds.minimum : "0")),
              maxQuantity: LIVING_FIXED_PARAMS.availableStock,
              label: `${snapshot.engine.feasibility.bounds.kind === "FINITE" ? snapshot.engine.feasibility.bounds.minimum : "0"}–${LIVING_FIXED_PARAMS.availableStock}`,
            }
          : { status: "INFEASIBLE", label: "เป็นไปไม่ได้" },
      });
    }
  });

  it("checks the inverse-price satang boundary using backend outputs", () => {
    for (const snapshot of HOME_LIVING_ENGINE_SNAPSHOTS) {
      const minimum = snapshot.engine.inversePricing.minimumRequiredUnitPriceSatang;
      if (minimum === null) {
        expect(snapshot.salesQuantity).toBe(0);
        continue;
      }

      const atMinimum = evaluate({
        analysisType: "ANALYSIS",
        context,
        unitPriceSatang: minimum,
        unitCostSatang: LIVING_FIXED_PARAMS.unitCostSatang,
        salesQuantity: snapshot.salesQuantity,
        availableStock,
      });
      const oneSatangBelow = evaluate({
        analysisType: "ANALYSIS",
        context,
        unitPriceSatang: (BigInt(minimum) - 1n).toString(),
        unitCostSatang: LIVING_FIXED_PARAMS.unitCostSatang,
        salesQuantity: snapshot.salesQuantity,
        availableStock,
      });
      if (atMinimum.analysisType !== "ANALYSIS" || oneSatangBelow.analysisType !== "ANALYSIS") {
        throw new Error("Expected analysis outputs for inverse-price boundary");
      }
      expect(BigInt(atMinimum.result.grossProfitSatang ?? "0")).toBeGreaterThanOrEqual(BigInt(LIVING_FIXED_PARAMS.targetProfitSatang));
      expect(BigInt(oneSatangBelow.result.grossProfitSatang ?? "0")).toBeLessThan(BigInt(LIVING_FIXED_PARAMS.targetProfitSatang));
    }
  });

  it("preserves negative, zero-margin, and zero-sales display states", () => {
    const breakEven = HOME_LIVING_SCENARIOS.find(({ id }) => id === "unit-breakeven");
    const loss = HOME_LIVING_SCENARIOS.find(({ id }) => id === "negative-profit");
    const noSales = HOME_LIVING_SCENARIOS.find(({ id }) => id === "zero-sales");

    expect(breakEven).toMatchObject({ grossProfitThb: 0, grossProfitStatus: "ZERO", grossMarginLabel: "0.00%" });
    expect(loss).toMatchObject({ grossProfitThb: -10000, grossProfitStatus: "NEGATIVE", grossMarginLabel: "−8.33%" });
    expect(noSales).toMatchObject({ revenueThb: 0, grossProfitThb: 0, grossMarginPct: null, grossMarginStatus: "UNKNOWN" });
    expect(noSales?.requiredPrice.status).toBe("INFEASIBLE");
  });
});
