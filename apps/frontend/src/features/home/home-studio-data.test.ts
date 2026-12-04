import { describe, expect, it } from "vitest";
import { HOME_STUDIO_REFERENCE } from "./model/home-studio-data.js";

describe("Home Decision Studio reference evidence", () => {
  it("uses the exact existing comparison snapshot for baseline and promotion charts", () => {
    expect(HOME_STUDIO_REFERENCE.baseline.chart).toEqual({
      revenue: 200000,
      cogs: 130000,
      grossProfit: 70000,
    });
    expect(HOME_STUDIO_REFERENCE.promotion.chart).toEqual({
      revenue: 216000,
      cogs: 156000,
      grossProfit: 60000,
    });
    expect(HOME_STUDIO_REFERENCE.proof.map.baseline.grossMarginRatio).toBe("7/20");
    expect(HOME_STUDIO_REFERENCE.proof.map.promotion.grossMarginRatio).toBe("5/18");
    expect(HOME_STUDIO_REFERENCE.proof.map.delta.grossProfit).toBe("−฿10,000");
  });

  it("uses the existing higher-price fixture and promotion feasibility result", () => {
    expect(HOME_STUDIO_REFERENCE.higherPrice).toMatchObject({
      unitPriceThb: 2200,
      salesQuantity: 80,
      cogsThb: 104000,
      grossProfitThb: 72000,
      profitDeltaVsBaselineThb: 2000,
    });
    expect(HOME_STUDIO_REFERENCE.feasibility).toMatchObject({
      minQuantity: 140,
      maxQuantity: 150,
    });
    expect(HOME_STUDIO_REFERENCE.inversePricing.minPriceThb).toBe(2000);
  });

  it("limits the sensitivity demonstration to precomputed fixed-volume cases", () => {
    expect(HOME_STUDIO_REFERENCE.fixedVolumePriceCases.map((scenario) => [
      scenario.unitPriceThb,
      scenario.salesQuantity,
      scenario.grossProfitThb,
    ])).toEqual([
      [1200, 100, -10000],
      [1300, 100, 0],
      [2000, 100, 70000],
    ]);
  });
});
