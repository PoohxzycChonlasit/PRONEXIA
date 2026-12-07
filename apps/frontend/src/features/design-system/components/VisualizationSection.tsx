"use client";

import type { EvaluationResult } from "@pronexia/contracts";
import { DsFinancialBarTexture, DsKpiCard, MediaSlot } from "../../../ui";
import { useAppLocale } from "../../../lib/app-locale";
import {
  ComparisonVarianceChart,
  FinancialCompositionBar,
  InventoryBalanceBar,
  PriceIntervalVisualizer,
  QuantityBoundsVisualizer,
  SensitivityNumericChart,
} from "../../../components/ds/FinancialCharts";

const SYNTHETIC_ANALYSIS_POSITIVE: Extract<EvaluationResult, { analysisType: "ANALYSIS" }>["result"] = {
  unitPriceSatang: "200000",
  unitCostSatang: "130000",
  salesQuantity: 100,
  revenueSatang: "20000000",
  cogsSatang: "13000000",
  grossProfitSatang: "7000000",
  grossMargin: { numerator: "7", denominator: "20" },
  remainingStock: 50,
  completeness: "COMPLETE",
  unavailable: [],
};

const SYNTHETIC_ANALYSIS_UNKNOWN: Extract<EvaluationResult, { analysisType: "ANALYSIS" }>["result"] = {
  unitPriceSatang: "150000",
  unitCostSatang: null,
  salesQuantity: 100,
  revenueSatang: "15000000",
  cogsSatang: null,
  grossProfitSatang: null,
  grossMargin: null,
  remainingStock: null,
  completeness: "PARTIAL",
  unavailable: [{ metric: "cogsSatang", reason: "UNIT_COST_UNKNOWN" }],
};

const SYNTHETIC_COMPARISON: Extract<EvaluationResult, { analysisType: "COMPARISON" }> = {
  analysisType: "COMPARISON",
  resolvedScenarioPriceSatang: "180000",
  baseline: SYNTHETIC_ANALYSIS_POSITIVE,
  scenario: {
    unitPriceSatang: "180000",
    unitCostSatang: "130000",
    salesQuantity: 120,
    revenueSatang: "21600000",
    cogsSatang: "15600000",
    grossProfitSatang: "6000000",
    grossMargin: { numerator: "5", denominator: "18" },
    remainingStock: 30,
    completeness: "COMPLETE",
    unavailable: [],
  },
  delta: {
    revenueSatang: "1600000",
    revenueRelative: { numerator: "2", denominator: "25" },
    cogsSatang: "2600000",
    cogsRelative: { numerator: "1", denominator: "5" },
    grossProfitSatang: "-1000000",
    grossProfitRelative: { numerator: "-1", denominator: "7" },
    grossMarginPercentagePoints: { numerator: "-65", denominator: "9" },
    remainingStock: -20,
  },
};

const SYNTHETIC_FEASIBILITY_FINITE: Extract<EvaluationResult, { analysisType: "FEASIBILITY" }> = {
  analysisType: "FEASIBILITY",
  status: "FEASIBLE",
  completeness: "COMPLETE",
  bounds: { kind: "FINITE", minimum: "80", maximum: "150" },
  knownConstraints: [],
  maxGrossProfitSatang: "10500000",
  shortfallGrossProfitSatang: null,
  limitations: [],
};

const SYNTHETIC_FEASIBILITY_UNBOUNDED: Extract<EvaluationResult, { analysisType: "FEASIBILITY" }> = {
  analysisType: "FEASIBILITY",
  status: "FEASIBLE",
  completeness: "COMPLETE",
  bounds: { kind: "UNBOUNDED", minimum: "80" },
  knownConstraints: [],
  maxGrossProfitSatang: null,
  shortfallGrossProfitSatang: null,
  limitations: [],
};

const SYNTHETIC_INVERSE: Extract<EvaluationResult, { analysisType: "INVERSE_PRICING" }> = {
  analysisType: "INVERSE_PRICING",
  status: "FEASIBLE",
  completeness: "COMPLETE",
  businessFeasible: true,
  supportedFeasible: true,
  minimumRequiredUnitPriceSatang: "180000",
  recommendedUnitPriceSatang: "180000",
  businessPriceInterval: {
    kind: "FINITE",
    minimum: { satang: "180000", reasons: ["GROSS_PROFIT_TARGET"] },
    maximum: { satang: "250000", reasons: ["USER_MAXIMUM_PRICE"] },
  },
  supportedPriceInterval: {
    kind: "FINITE",
    minimum: { satang: "180000", reasons: ["GROSS_PROFIT_TARGET"] },
    maximum: { satang: "250000", reasons: ["USER_MAXIMUM_PRICE"] },
  },
  grossProfitSurplusSatang: "0",
  grossProfitShortfallSatang: null,
  result: {
    unitPriceSatang: "180000",
    unitCostSatang: "130000",
    salesQuantity: 100,
    revenueSatang: "18000000",
    cogsSatang: "13000000",
    grossProfitSatang: "5000000",
    grossMargin: { numerator: "5", denominator: "18" },
    remainingStock: null,
    completeness: "COMPLETE",
    unavailable: [],
  },
  limitations: [],
};

const SYNTHETIC_SENSITIVITY: Extract<EvaluationResult, { analysisType: "SENSITIVITY" }> = {
  analysisType: "SENSITIVITY",
  axis: "UNIT_PRICE",
  baselineIndex: 2,
  minimumGrossProfitSatang: "5000000",
  baseline: SYNTHETIC_ANALYSIS_POSITIVE,
  points: [
    {
      axisValue: "100000",
      isBaseline: false,
      result: { ...SYNTHETIC_ANALYSIS_POSITIVE, unitPriceSatang: "100000", revenueSatang: "10000000", grossProfitSatang: "-3000000", grossMargin: { numerator: "-3", denominator: "10" } },
      deltaGrossProfitSatang: "-10000000",
      deltaMarginPercentagePoints: null,
      targetHeadroomSatang: "-8000000",
      targetStatus: "NOT_MET",
    },
    {
      axisValue: "150000",
      isBaseline: false,
      result: { ...SYNTHETIC_ANALYSIS_POSITIVE, unitPriceSatang: "150000", revenueSatang: "15000000", grossProfitSatang: "2000000", grossMargin: { numerator: "2", denominator: "15" } },
      deltaGrossProfitSatang: "-5000000",
      deltaMarginPercentagePoints: null,
      targetHeadroomSatang: "-3000000",
      targetStatus: "NOT_MET",
    },
    {
      axisValue: "200000",
      isBaseline: true,
      result: SYNTHETIC_ANALYSIS_POSITIVE,
      deltaGrossProfitSatang: "0",
      deltaMarginPercentagePoints: { numerator: "0", denominator: "1" },
      targetHeadroomSatang: "2000000",
      targetStatus: "MET",
    },
    {
      axisValue: "300000",
      isBaseline: false,
      result: { ...SYNTHETIC_ANALYSIS_POSITIVE, unitPriceSatang: "300000", revenueSatang: "30000000", grossProfitSatang: "17000000", grossMargin: { numerator: "17", denominator: "30" } },
      deltaGrossProfitSatang: "10000000",
      deltaMarginPercentagePoints: null,
      targetHeadroomSatang: "12000000",
      targetStatus: "MET",
    },
  ],
  limitations: [],
};

export function VisualizationSection() {
  const { isTh } = useAppLocale();
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[var(--px-ink)]">
          {isTh
            ? "การ์ดตัวเลขการเงิน (DsKpiCard — Synthetic Cotton Tee Proof)"
            : "Financial KPI Cards (DsKpiCard — Synthetic Cotton Tee Proof)"}
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <DsKpiCard
            label={isTh ? "รายรับ (Revenue)" : "Revenue"}
            value="200,000.00 THB"
            subtext={isTh ? "100 ชิ้น × 2,000.00 THB" : "100 units × 2,000.00 THB"}
            accent="revenue"
          />
          <DsKpiCard
            label={isTh ? "ต้นทุนขาย (COGS)" : "Cost of Goods Sold (COGS)"}
            value="130,000.00 THB"
            subtext={isTh ? "100 ชิ้น × 1,300.00 THB" : "100 units × 1,300.00 THB"}
            accent="cost"
          />
          <DsKpiCard
            label={isTh ? "กำไรขั้นต้น (Gross Profit)" : "Gross Profit"}
            value="70,000.00 THB"
            subtext={isTh ? "อัตรากำไร 35% (7/20)" : "Gross margin 35% (7/20)"}
            accent="profit"
          />
        </div>
      </section>

      <section
        data-testid="ds-production-charts-showcase"
        className="space-y-4 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface)] p-5"
      >
        <div>
          <h2 className="text-lg font-semibold text-[var(--px-ink)]">
            Production Financial Visualizations (FinancialCharts.tsx — Synthetic Fixtures)
          </h2>
          <p className="mt-1 text-xs text-[var(--px-muted)]">
            {isTh
              ? "คอมโพเนนต์จริงที่ใช้งานใน Decision Lab และ Report Detail · ข้อมูลด้านล่างเป็นชุดข้อมูลสังเคราะห์สำหรับทดสอบสถานะ บวก ลบ ศูนย์ ไม่ทราบค่า และช่วงไม่จำกัด"
              : "Production components used in Decision Lab and Report Detail · Below are synthetic fixtures testing positive, negative, zero, unknown, and unbounded states"}
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <FinancialCompositionBar result={SYNTHETIC_ANALYSIS_POSITIVE} testId="ds-chart-composition-positive" />
          <FinancialCompositionBar result={SYNTHETIC_ANALYSIS_UNKNOWN} testId="ds-chart-composition-unknown" />
          <InventoryBalanceBar salesQuantity={100} availableUnits={150} remainingStock={50} testId="ds-chart-inventory-ok" />
          <ComparisonVarianceChart result={SYNTHETIC_COMPARISON} testId="ds-chart-comparison" />
          <QuantityBoundsVisualizer result={SYNTHETIC_FEASIBILITY_FINITE} testId="ds-chart-feasibility-finite" />
          <QuantityBoundsVisualizer result={SYNTHETIC_FEASIBILITY_UNBOUNDED} testId="ds-chart-feasibility-unbounded" />
        </div>

        <PriceIntervalVisualizer result={SYNTHETIC_INVERSE} testId="ds-chart-inverse" />
        <SensitivityNumericChart result={SYNTHETIC_SENSITIVITY} testId="ds-chart-sensitivity" />
      </section>

      <section className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-5">
        <h2 className="text-lg font-semibold text-[var(--px-ink)]">
          {isTh
            ? "พื้นผิวกราฟเชิงโครงสร้าง (DsFinancialBarTexture — Reduced-Motion Safe)"
            : "Structural Chart Texture (DsFinancialBarTexture — Reduced-Motion Safe)"}
        </h2>
        <div className="relative mt-4 h-36 overflow-hidden rounded-lg bg-[var(--px-graphite)] p-3">
          <DsFinancialBarTexture id="ds-cotton-tee" costShare={65} grossProfitShare={35} selected />
        </div>
      </section>

      <section className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-5">
        <h2 className="text-lg font-semibold text-[var(--px-ink)]">
          {isTh
            ? "โครงสร้างพื้นที่สื่อแบบซ้อนชั้น (MediaSlot — M4 Placeholder Geometry)"
            : "Layered Media Slot Geometry (MediaSlot — M4 Placeholder Geometry)"}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <MediaSlot
            assetId="DS-DEMO-HERO"
            label="HERO MOTION VIDEO"
            ratioLabel="16:9 · Static Fallback"
            layerLabel="z-0 Background"
            tone="dark"
            className="aspect-video"
          />
          <MediaSlot
            assetId="DS-DEMO-EDITORIAL"
            label="RETAIL EDITORIAL IMAGE"
            ratioLabel="16:10 · Focal Center"
            layerLabel="z-10 Editorial"
            tone="light"
            className="aspect-[16/10]"
          />
        </div>
      </section>
    </div>
  );
}
