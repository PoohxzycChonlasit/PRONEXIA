import { describe, expect, it } from "vitest";
import type { ComparisonInput } from "@pronexia/contracts";
import { evaluate } from "../../../../backend/src/engine/simulation.js";
import { HOME_DEMO_INPUT, HOME_DEMO_SNAPSHOT, type HomeDemoSnapshot } from "./model/home-demo.js";
import { getHomeProofView } from "./model/home-presentation.js";

function evaluateComparison(input: ComparisonInput): HomeDemoSnapshot {
  const result = evaluate(input);
  if (result.analysisType !== "COMPARISON") throw new Error("Expected a comparison evaluation");
  return result;
}

describe("Home financial proof", () => {
  it("matches the exact synthetic comparison against the existing financial engine", () => {
    const result = evaluate(HOME_DEMO_INPUT);

    expect(result).toStrictEqual(HOME_DEMO_SNAPSHOT);
    expect(result).toMatchObject({
      analysisType: "COMPARISON",
      resolvedScenarioPriceSatang: "180000",
      baseline: {
        revenueSatang: "20000000",
        cogsSatang: "13000000",
        grossProfitSatang: "7000000",
        grossMargin: { numerator: "7", denominator: "20" },
      },
      scenario: {
        revenueSatang: "21600000",
        cogsSatang: "15600000",
        grossProfitSatang: "6000000",
        grossMargin: { numerator: "5", denominator: "18" },
      },
      delta: {
        revenueSatang: "1600000",
        grossProfitSatang: "-1000000",
        grossProfitRelative: { numerator: "-1", denominator: "7" },
        grossMarginPercentagePoints: { numerator: "-65", denominator: "9" },
      },
    });
  });

  it("detects an input change when the stored result snapshot is stale", () => {
    const changedInput = {
      ...HOME_DEMO_INPUT,
      scenario: { ...HOME_DEMO_INPUT.scenario, salesQuantity: 121 },
    };

    expect(evaluate(changedInput)).not.toStrictEqual(HOME_DEMO_SNAPSHOT);
  });

  it("derives the displayed table and map values from the same result snapshot", () => {
    const view = getHomeProofView(HOME_DEMO_SNAPSHOT);

    expect(view.map.baseline).toMatchObject({
      price: "฿2,000",
      assumedQuantity: "100",
      revenue: "฿200,000",
      cogs: "฿130,000",
      grossProfit: "฿70,000",
      grossMargin: "35%",
      grossMarginRatio: "7/20",
      cogsWidth: "60.2%",
      grossProfitWidth: "32.4%",
    });
    expect(view.map.promotion).toMatchObject({
      price: "฿1,800",
      assumedQuantity: "120",
      revenue: "฿216,000",
      cogs: "฿156,000",
      grossProfit: "฿60,000",
      grossMargin: "27.78%",
      grossMarginRatio: "5/18",
      cogsWidth: "72.2%",
      grossProfitWidth: "27.8%",
    });

    expect(view.map.delta).toMatchObject({
      revenue: "+฿16,000",
      grossProfit: "−฿10,000",
      grossMarginPercentagePoints: { numerator: "-65", denominator: "9" },
    });
    expect(view.rows).toEqual([
      { label: "ราคาขายต่อชิ้น", baseline: "฿2,000", promotion: "฿1,800", delta: "−฿200 (−10%)" },
      { label: "ต้นทุนต่อชิ้น", baseline: "฿1,300", promotion: "฿1,300", delta: "฿0 (0%)" },
      { label: "จำนวนขาย (สมมติ)", baseline: "100 ชิ้น", promotion: "120 ชิ้น", delta: "+20 ชิ้น (+20%)" },
      { label: "รายรับ", baseline: "฿200,000", promotion: "฿216,000", delta: "+฿16,000 (+8%)", exactRelativeChange: "2/25" },
      { label: "ต้นทุนขาย", baseline: "฿130,000", promotion: "฿156,000", delta: "+฿26,000 (+20%)" },
      { label: "กำไรขั้นต้น", baseline: "฿70,000", promotion: "฿60,000", delta: "−฿10,000 (−1/7)" },
      { label: "อัตรากำไรขั้นต้น", baseline: "35% (7/20)", promotion: "27.78% (5/18)", delta: "−7.22 จุดเปอร์เซ็นต์ · −65/9 pp" },
    ]);
  });

  it("keeps both cases on the shared 216000 THB revenue scale", () => {
    const { baseline, promotion } = getHomeProofView(HOME_DEMO_SNAPSHOT).map;
    const width = (value: string) => Number.parseFloat(value);

    expect(width(baseline.cogsWidth) + width(baseline.grossProfitWidth)).toBeCloseTo(200 / 216 * 100, 1);
    expect(width(promotion.cogsWidth) + width(promotion.grossProfitWidth)).toBe(100);
  });

  it("preserves unavailable engine relative deltas instead of inventing a percentage", () => {
    const input = {
      ...HOME_DEMO_INPUT,
      baseline: { ...HOME_DEMO_INPUT.baseline, unitCostSatang: "0" },
      scenario: { ...HOME_DEMO_INPUT.scenario, unitCostSatang: "10000" },
    };
    const result = evaluateComparison(input);

    expect(result.delta.cogsSatang).toBe("1200000");
    expect(result.delta.cogsRelative).toBeNull();
    const view = getHomeProofView(result);
    expect(view.rows.find((row) => row.label === "ต้นทุนขาย")?.delta).toBe("+฿12,000");
  });

  it("projects margins from a refreshed authoritative result", () => {
    const input = {
      ...HOME_DEMO_INPUT,
      scenario: { ...HOME_DEMO_INPUT.scenario, unitCostSatang: "150000" },
    };
    const view = getHomeProofView(evaluateComparison(input));

    expect(view.map.baseline.grossMargin).toBe("35%");
    expect(view.map.promotion.grossMargin).toBe("16.67%");
  });
});
