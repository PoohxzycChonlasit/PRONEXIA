import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  ComparisonVarianceChart,
  FinancialCompositionBar,
  InventoryBalanceBar,
  PriceIntervalVisualizer,
  QuantityBoundsVisualizer,
  SensitivityNumericChart,
} from "./FinancialCharts";
import { CatalogAnalyticsPanel } from "../../features/products/components/CatalogAnalyticsPanel";
import type { ProductRecord } from "@pronexia/contracts";
import { createBigIntCoordinateScale } from "../charts/bigint-coordinate-scale";

describe("PRX-04 FinancialCharts independent exact-value oracles", () => {
  it("FinancialCompositionBar distinguishes positive, negative, zero, known zero cost, unknown cost, and undefined margin", () => {
    const positiveHtml = renderToStaticMarkup(
      createElement(FinancialCompositionBar, {
        result: {
          unitPriceSatang: "200000",
          unitCostSatang: "130000",
          salesQuantity: 100,
          revenueSatang: "20000000",
          cogsSatang: "13000000",
          grossProfitSatang: "7000000",
          grossMargin: { numerator: "7", denominator: "20" },
          remainingStock: 20,
          completeness: "COMPLETE",
          unavailable: [],
        },
      }),
    );
    expect(positiveHtml).toContain("200,000.00 THB");
    expect(positiveHtml).toContain("130,000.00 THB");
    expect(positiveHtml).toContain("70,000.00 THB");
    expect(positiveHtml).toContain("35% (7/20)");
    expect(positiveHtml).toContain('data-testid="financial-margin-tone" data-tone="positive"');
    expect(positiveHtml).toContain('data-testid="financial-composition-plot"');
    expect(positiveHtml).toContain('data-testid="financial-composition-readout"');
    expect(positiveHtml).toContain('data-chart-point-count="3"');
    expect((positiveHtml.match(/data-testid="financial-composition-row"/g) ?? [])).toHaveLength(3);
    expect(positiveHtml).toContain('data-value-satang="20000000"');

    const negativeHtml = renderToStaticMarkup(
      createElement(FinancialCompositionBar, {
        result: {
          unitPriceSatang: "120000",
          unitCostSatang: "130000",
          salesQuantity: 100,
          revenueSatang: "12000000",
          cogsSatang: "13000000",
          grossProfitSatang: "-1000000",
          grossMargin: { numerator: "-1", denominator: "12" },
          remainingStock: null,
          completeness: "COMPLETE",
          unavailable: [],
        },
      }),
    );
    expect(negativeHtml).toContain("-10,000.00 THB");
    expect(negativeHtml).toContain('data-testid="financial-margin-tone" data-tone="negative"');

    const zeroMarginHtml = renderToStaticMarkup(createElement(FinancialCompositionBar, {
      result: {
        unitPriceSatang: "130000", unitCostSatang: "130000", salesQuantity: 100,
        revenueSatang: "13000000", cogsSatang: "13000000", grossProfitSatang: "0",
        grossMargin: { numerator: "0", denominator: "1" }, remainingStock: null,
        completeness: "COMPLETE", unavailable: [],
      },
    }));
    expect(zeroMarginHtml).toContain('data-testid="financial-margin-tone" data-tone="neutral"');

    const zeroSalesUnknownCostHtml = renderToStaticMarkup(
      createElement(FinancialCompositionBar, {
        result: {
          unitPriceSatang: "200000",
          unitCostSatang: null,
          salesQuantity: 0,
          revenueSatang: "0",
          cogsSatang: null,
          grossProfitSatang: null,
          grossMargin: null,
          remainingStock: null,
          completeness: "PARTIAL",
          unavailable: [],
        },
      }),
    );
    expect(zeroSalesUnknownCostHtml).toContain("0.00 THB");
    expect(zeroSalesUnknownCostHtml).toContain("ไม่ทราบ");
    expect(zeroSalesUnknownCostHtml).toContain("คำนวณไม่ได้");
    expect(zeroSalesUnknownCostHtml).toContain('data-testid="financial-margin-tone" data-tone="unknown"');
    expect(zeroSalesUnknownCostHtml).not.toContain("NaN");
    expect(zeroSalesUnknownCostHtml).not.toContain("Infinity");

    const knownZeroCostHtml = renderToStaticMarkup(
      createElement(FinancialCompositionBar, {
        result: {
          unitPriceSatang: "10000",
          unitCostSatang: "0",
          salesQuantity: 10,
          revenueSatang: "100000",
          cogsSatang: "0",
          grossProfitSatang: "100000",
          grossMargin: { numerator: "1", denominator: "1" },
          remainingStock: null,
          completeness: "COMPLETE",
          unavailable: [],
        },
      }),
    );
    expect(knownZeroCostHtml).toContain("1,000.00 THB");
    expect(knownZeroCostHtml).toContain("0.00 THB");
    expect(knownZeroCostHtml).not.toContain("ไม่ทราบ");
    expect(knownZeroCostHtml).toContain('data-value-satang="0"');
  });

  it("ComparisonVarianceChart marks unknown and zero gross-profit deltas without positive styling", () => {
    const common = {
      analysisType: "COMPARISON" as const,
      resolvedScenarioPriceSatang: "200000",
      baseline: {
        unitPriceSatang: "200000", unitCostSatang: "130000", salesQuantity: 100,
        revenueSatang: "20000000", cogsSatang: "13000000", grossProfitSatang: "7000000",
        grossMargin: { numerator: "7", denominator: "20" }, remainingStock: null,
        completeness: "COMPLETE" as const, unavailable: [],
      },
      scenario: {
        unitPriceSatang: "200000", unitCostSatang: "130000", salesQuantity: 100,
        revenueSatang: "20000000", cogsSatang: "13000000", grossProfitSatang: "7000000",
        grossMargin: { numerator: "7", denominator: "20" }, remainingStock: null,
        completeness: "COMPLETE" as const, unavailable: [],
      },
    };
    const unknownHtml = renderToStaticMarkup(createElement(ComparisonVarianceChart, {
      result: {
        ...common,
        baseline: {
          ...common.baseline, unitCostSatang: null, cogsSatang: null,
          grossProfitSatang: null, grossMargin: null, completeness: "PARTIAL",
        },
        scenario: {
          ...common.scenario, unitCostSatang: null, cogsSatang: null,
          grossProfitSatang: null, grossMargin: null, completeness: "PARTIAL",
        },
        delta: {
          revenueSatang: "0", revenueRelative: null, cogsSatang: null,
          grossProfitSatang: null, grossProfitRelative: null,
          grossMarginPercentagePoints: null, remainingStock: null,
        },
      },
    }));
    expect(unknownHtml).toContain('data-testid="comparison-delta-grossProfit" data-tone="unknown"');
    expect(unknownHtml).toContain("Δ ไม่ทราบ");
    expect(unknownHtml).toContain('data-testid="comparison-variance-plot"');
    expect(unknownHtml).toContain('data-testid="comparison-variance-readout"');
    expect(unknownHtml).toContain('data-chart-point-count="4"');
    expect((unknownHtml.match(/data-testid="comparison-variance-row"/g) ?? [])).toHaveLength(2);
    expect(unknownHtml).toContain('data-baseline-satang="unknown" data-scenario-satang="unknown"');

    const zeroHtml = renderToStaticMarkup(createElement(ComparisonVarianceChart, {
      result: {
        ...common,
        delta: {
          revenueSatang: "0", revenueRelative: null, cogsSatang: "0",
          grossProfitSatang: "0", grossProfitRelative: null,
          grossMarginPercentagePoints: { numerator: "0", denominator: "1" }, remainingStock: null,
        },
      },
    }));
    expect(zeroHtml).toContain('data-testid="comparison-delta-grossProfit" data-tone="neutral"');

    const liveProfitHtml = renderToStaticMarkup(createElement(ComparisonVarianceChart, {
      result: {
        ...common,
        delta: {
          revenueSatang: "0", revenueRelative: null, cogsSatang: "0",
          grossProfitSatang: "0", grossProfitRelative: null,
          grossMarginPercentagePoints: { numerator: "0", denominator: "1" }, remainingStock: null,
        },
      },
      grossProfitOnly: true,
      testId: "comparison-profit-chart",
    }));
    expect(liveProfitHtml).toContain("กำไรขั้นต้น · ฐานเทียบทางเลือก");
    expect(liveProfitHtml).toContain('data-testid="comparison-variance-plot" data-chart-point-count="2"');
    expect((liveProfitHtml.match(/data-testid="comparison-variance-row"/g) ?? [])).toHaveLength(1);
    expect(liveProfitHtml).not.toContain('data-testid="comparison-delta-revenue"');
  });

  it("InventoryBalanceBar keeps zero sales and shortage signs in its ECharts plot and exact readout", () => {
    const html = renderToStaticMarkup(createElement(InventoryBalanceBar, {
      salesQuantity: 0,
      availableUnits: 1,
      remainingStock: 1,
    }));
    expect(html).toContain('data-testid="analysis-inventory-balance-plot"');
    expect(html).toContain('data-testid="analysis-inventory-balance-readout"');
    expect(html).toContain('data-chart-point-count="2"');
    expect(html).toContain('data-series-value="0"');
    expect(html).toContain("0 ชิ้น");
    expect(html).toContain("สต็อกที่มี");
  });

  it("CatalogAnalyticsPanel exposes ECharts plots with exact values for known zero, unknown, and one-satang prices", () => {
    const timestamp = "2026-12-05T00:00:00.000Z";
    const products: ProductRecord[] = [
      {
        id: "00000000-0000-4000-8000-000000000001",
        sku: "SATANG-1",
        name: "One satang price",
        category: "Basic",
        unitPriceSatang: "1",
        unitCostSatang: "0",
        source: "MANUAL",
        revision: 1,
        createdAt: timestamp,
        updatedAt: timestamp,
        archivedAt: null,
      },
      {
        id: "00000000-0000-4000-8000-000000000002",
        sku: "UNKNOWN-COST",
        name: "Unknown cost product",
        category: null,
        unitPriceSatang: "2",
        unitCostSatang: null,
        source: "MANUAL",
        revision: 1,
        createdAt: timestamp,
        updatedAt: timestamp,
        archivedAt: null,
      },
      {
        id: "00000000-0000-4000-8000-000000000003",
        sku: "LOSS-ITEM",
        name: "Negative unit result",
        category: "Basic",
        unitPriceSatang: "100",
        unitCostSatang: "200",
        source: "MANUAL",
        revision: 1,
        createdAt: timestamp,
        updatedAt: timestamp,
        archivedAt: null,
      },
    ];
    const html = renderToStaticMarkup(createElement(CatalogAnalyticsPanel, {
      items: products,
      pageNumber: 1,
      search: "",
      statusFilter: "ACTIVE",
    }));

    expect(html).toContain('data-testid="catalog-completeness-plot"');
    expect(html).toContain('data-testid="catalog-category-breakdown-plot"');
    expect(html).toContain('data-testid="catalog-price-distribution-plot"');
    expect(html).toContain('data-testid="catalog-price-cost-scatter-plot"');
    expect(html).toContain('data-testid="catalog-price-distribution-plot" data-chart-point-count="3"');
    expect(html).toContain('data-testid="catalog-price-cost-scatter-plot" data-chart-point-count="2"');
    expect(html).toContain('data-testid="catalog-price-readout"');
    expect(html).toContain('data-testid="catalog-scatter-readout"');
    expect(html).toContain('data-price-satang="1" data-chart-coordinate="0.01"');
    expect(html).toContain('data-price-satang="1" data-cost-satang="0" data-unit-profit-satang="1"');
    expect((html.match(/data-testid="catalog-price-readout-row"/g) ?? [])).toHaveLength(3);
    expect((html.match(/data-testid="catalog-scatter-readout-row"/g) ?? [])).toHaveLength(2);
    expect((html.match(/data-testid="catalog-category-row"/g) ?? [])).toHaveLength(2);
    expect(html).toContain("0.01 THB");
    expect(html).toContain("0.02 THB");
    expect(html).toContain("ไม่ทราบ (null) 1");
    expect(html).toContain("0.00 THB");
    expect(html).toContain("-1.00 THB");
  });

  it("normalizes extreme BigInt values to finite coordinates and retains one-satang chart precision at ordinary scale", () => {
    const huge = BigInt("9".repeat(500));
    const scale = createBigIntCoordinateScale([huge, -huge, 1n], 2);
    expect(Number.isFinite(scale.toCoordinate(huge))).toBe(true);
    expect(Number.isFinite(scale.toCoordinate(-huge))).toBe(true);
    expect(scale.toCoordinate(huge)).toBeGreaterThan(0);
    expect(scale.toCoordinate(-huge)).toBeLessThan(0);
    expect(scale.axisName("THB")).toBe("THB (× 10^193)");
    expect(createBigIntCoordinateScale([1n], 2).toCoordinate(1n)).toBe(0.01);
  });

  it("QuantityBoundsVisualizer renders exact large unbounded bounds and empty bounds without NaN/Infinity", () => {
    const hugeBound = (10n ** 61n).toString();
    const hugeHtml = renderToStaticMarkup(
      createElement(QuantityBoundsVisualizer, {
        result: {
          analysisType: "FEASIBILITY",
          status: "FEASIBLE",
          completeness: "COMPLETE",
          bounds: { kind: "UNBOUNDED", minimum: hugeBound },
          knownConstraints: [],
          limitations: [],
        },
      }),
    );
    expect(hugeHtml).toContain((10n ** 61n).toLocaleString("th-TH"));
    expect(hugeHtml).not.toContain("NaN");
    expect(hugeHtml).not.toContain("Infinity");

    const infeasibleHtml = renderToStaticMarkup(
      createElement(QuantityBoundsVisualizer, {
        result: {
          analysisType: "FEASIBILITY",
          status: "INFEASIBLE",
          completeness: "COMPLETE",
          bounds: { kind: "EMPTY", reason: "MAX_STOCK_BELOW_PROFIT_TARGET" },
          maxGrossProfitSatang: "5000000",
          knownConstraints: [],
          limitations: [],
        },
      }),
    );
    expect(infeasibleHtml).toContain("EMPTY");
    expect(infeasibleHtml).not.toContain("NaN");
  });

  it("QuantityBoundsVisualizer preserves exact large finite endpoints", () => {
    const minimum = 10n ** 61n;
    const maximum = minimum * 2n;
    const html = renderToStaticMarkup(
      createElement(QuantityBoundsVisualizer, {
        result: {
          analysisType: "FEASIBILITY",
          status: "FEASIBLE",
          completeness: "COMPLETE",
          bounds: { kind: "FINITE", minimum: minimum.toString(), maximum: maximum.toString() },
          knownConstraints: [],
          limitations: [],
        },
      }),
    );

    expect(html).toContain(minimum.toLocaleString("th-TH"));
    expect(html).toContain(maximum.toLocaleString("th-TH"));
    expect(html).toContain("FINITE");
    expect(html).not.toContain("NaN");
    expect(html).not.toContain("Infinity");
  });

  for (const { label, minimum, maximum } of [
    { label: "equal zero endpoints", minimum: "0", maximum: "0" },
    { label: "adjacent zero and one endpoints", minimum: "0", maximum: "1" },
    { label: "equal nonzero endpoints", minimum: "7", maximum: "7" },
    { label: "adjacent nonzero endpoints", minimum: "7", maximum: "8" },
  ]) {
    it(`QuantityBoundsVisualizer keeps ${label} labels readable outside the SVG`, () => {
      const html = renderToStaticMarkup(
        createElement(QuantityBoundsVisualizer, {
          result: {
            analysisType: "FEASIBILITY",
            status: "FEASIBLE",
            completeness: "COMPLETE",
            bounds: { kind: "FINITE", minimum, maximum },
            knownConstraints: [],
            limitations: [],
          },
        }),
      );
      const minimumLabel = BigInt(minimum).toLocaleString("th-TH");
      const maximumLabel = BigInt(maximum).toLocaleString("th-TH");
      const svg = html.match(/<svg[\s\S]*?<\/svg>/)?.[0];

      expect(svg).toBeDefined();
      expect(svg).not.toMatch(/<text[^>]*>0<\/text>/);
      expect(svg).not.toContain(`>${minimumLabel}</text>`);
      expect(svg).not.toContain(`>${maximumLabel}</text>`);
      expect(html).toContain(`aria-label="สถานะเป้าหมาย มีช่วงจำนวนที่สอดคล้อง; ช่วงจำนวนที่เป็นไปได้: ${minimumLabel}–${maximumLabel} ชิ้น"`);
      expect(html).toContain(`ขั้นต่ำ: ${minimumLabel} ชิ้น`);
      expect(html).toContain(`ขั้นสูง: ${maximumLabel} ชิ้น`);
      expect(html).toContain("break-all");
      expect(html).toContain("sm:grid-cols-2");
    });
  }

  it("PriceIntervalVisualizer renders exact satang minimum-price boundary and infeasible state", () => {
    const html = renderToStaticMarkup(
      createElement(PriceIntervalVisualizer, {
        result: {
          analysisType: "INVERSE_PRICING",
          status: "FEASIBLE",
          completeness: "COMPLETE",
          businessFeasible: true,
          supportedFeasible: true,
          minimumRequiredUnitPriceSatang: "188334",
          recommendedUnitPriceSatang: "188334",
          businessPriceInterval: {
            kind: "UNBOUNDED",
            minimum: { satang: "188334", reasons: ["GROSS_PROFIT_TARGET"] },
          },
          supportedPriceInterval: {
            kind: "FINITE",
            minimum: { satang: "188334", reasons: ["GROSS_PROFIT_TARGET"] },
            maximum: { satang: "1000000000000", reasons: ["SUPPORTED_PRICE_CAP"] },
          },
          grossProfitSurplusSatang: "80",
          grossProfitShortfallSatang: "0",
          result: null,
          limitations: [],
        },
      }),
    );
    expect(html).toContain("1,883.34 THB");
    expect(html).not.toContain("NaN");
    expect(html).not.toContain("Infinity");
  });

  it("SensitivityNumericChart handles irregular numeric intervals, negative targets, and unknown cost without NaN", () => {
    const html = renderToStaticMarkup(
      createElement(SensitivityNumericChart, {
        result: {
          analysisType: "SENSITIVITY",
          axis: "UNIT_PRICE",
          baselineIndex: 1,
          minimumGrossProfitSatang: null,
          limitations: [],
          baseline: {
            unitPriceSatang: "200000",
            unitCostSatang: "130000",
            salesQuantity: 100,
            revenueSatang: "20000000",
            cogsSatang: "13000000",
            grossProfitSatang: "7000000",
            grossMargin: { numerator: "7", denominator: "20" },
            remainingStock: null,
            completeness: "COMPLETE",
            unavailable: [],
          },
          points: [
            {
              axisValue: "100000",
              isBaseline: false,
              targetStatus: "NOT_SELECTED",
              deltaGrossProfitSatang: "-10000000",
              deltaMarginPercentagePoints: null,
              targetHeadroomSatang: null,
              result: {
                unitPriceSatang: "100000",
                unitCostSatang: "130000",
                salesQuantity: 100,
                revenueSatang: "10000000",
                cogsSatang: "13000000",
                grossProfitSatang: "-3000000",
                grossMargin: { numerator: "-3", denominator: "10" },
                remainingStock: null,
                completeness: "COMPLETE",
                unavailable: [],
              },
            },
            {
              axisValue: "200000",
              isBaseline: true,
              targetStatus: "MET",
              deltaGrossProfitSatang: "0",
              deltaMarginPercentagePoints: { numerator: "0", denominator: "1" },
              targetHeadroomSatang: "7500000",
              result: {
                unitPriceSatang: "200000",
                unitCostSatang: "130000",
                salesQuantity: 100,
                revenueSatang: "20000000",
                cogsSatang: "13000000",
                grossProfitSatang: "7000000",
                grossMargin: { numerator: "7", denominator: "20" },
                remainingStock: null,
                completeness: "COMPLETE",
                unavailable: [],
              },
            },
            {
              axisValue: "300000",
              isBaseline: false,
              targetStatus: "NOT_SELECTED",
              deltaGrossProfitSatang: "0",
              deltaMarginPercentagePoints: null,
              targetHeadroomSatang: null,
              result: {
                unitPriceSatang: "500000",
                unitCostSatang: null,
                salesQuantity: 100,
                revenueSatang: "50000000",
                cogsSatang: null,
                grossProfitSatang: null,
                grossMargin: null,
                remainingStock: null,
                completeness: "PARTIAL",
                unavailable: [],
              },
            },
            {
              axisValue: "500000",
              isBaseline: false,
              targetStatus: "NOT_SELECTED",
              deltaGrossProfitSatang: "30000000",
              deltaMarginPercentagePoints: null,
              targetHeadroomSatang: null,
              result: {
                unitPriceSatang: "500000",
                unitCostSatang: "130000",
                salesQuantity: 100,
                revenueSatang: "50000000",
                cogsSatang: "13000000",
                grossProfitSatang: "37000000",
                grossMargin: { numerator: "37", denominator: "50" },
                remainingStock: null,
                completeness: "COMPLETE",
                unavailable: [],
              },
            },
          ],
        },
      }),
    );
    expect(html).toContain('data-axis-scale="numeric"');
    expect(html).toContain("70,000.00 THB");
    expect(html).toContain('data-y-domain-min="-30000"');
    expect(html).toContain('data-y-domain-max="370000"');
    expect(html).toContain('data-unknown-point-count="1"');
    expect(html).toContain('data-profit-sign="negative" data-target-status="NOT_SELECTED"');
    expect(html).toContain('data-testid="sensitivity-numeric-plot"');
    expect(html).toContain('data-testid="sensitivity-points-readout"');
    expect(html).toContain('data-chart-point-count="4"');
    expect((html.match(/data-testid="sensitivity-point-row"/g) ?? [])).toHaveLength(4);
    expect(html).toContain('data-profit-sign="negative" data-target-status="NOT_SELECTED"');
    expect(html).not.toContain("NaN");
    expect(html).not.toContain("Infinity");

    const negativeTargetMetHtml = renderToStaticMarkup(createElement(SensitivityNumericChart, {
      result: {
        analysisType: "SENSITIVITY",
        axis: "UNIT_PRICE",
        baselineIndex: 1,
        minimumGrossProfitSatang: "-5000000",
        limitations: [],
        baseline: {
          unitPriceSatang: "200000", unitCostSatang: "130000", salesQuantity: 100,
          revenueSatang: "20000000", cogsSatang: "13000000", grossProfitSatang: "7000000",
          grossMargin: { numerator: "7", denominator: "20" }, remainingStock: null,
          completeness: "COMPLETE", unavailable: [],
        },
        points: [
          {
            axisValue: "100000", isBaseline: false, targetStatus: "MET",
            deltaGrossProfitSatang: "-10000000", deltaMarginPercentagePoints: null,
            targetHeadroomSatang: "2000000",
            result: {
              unitPriceSatang: "100000", unitCostSatang: "130000", salesQuantity: 100,
              revenueSatang: "10000000", cogsSatang: "13000000", grossProfitSatang: "-3000000",
              grossMargin: { numerator: "-3", denominator: "10" }, remainingStock: null,
              completeness: "COMPLETE", unavailable: [],
            },
          },
          {
            axisValue: "200000", isBaseline: true, targetStatus: "MET",
            deltaGrossProfitSatang: "0", deltaMarginPercentagePoints: { numerator: "0", denominator: "1" },
            targetHeadroomSatang: "12000000",
            result: {
              unitPriceSatang: "200000", unitCostSatang: "130000", salesQuantity: 100,
              revenueSatang: "20000000", cogsSatang: "13000000", grossProfitSatang: "7000000",
              grossMargin: { numerator: "7", denominator: "20" }, remainingStock: null,
              completeness: "COMPLETE", unavailable: [],
            },
          },
        ],
      },
    }));
    expect(negativeTargetMetHtml).toContain('data-profit-sign="negative" data-target-status="MET"');
    expect(negativeTargetMetHtml).not.toContain('data-profit-sign="negative" data-target-status="MET" fill="var(--px-profit)"');
  });
});
