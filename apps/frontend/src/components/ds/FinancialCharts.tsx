"use client";

import { useState } from "react";
import type { EvaluationResult, SensitivityAxis } from "@pronexia/contracts";
import { LazyEChartSurface } from "../charts/LazyEChartSurface";
import type { PronexiaEChartsOption } from "../charts/EChartSurface";
import { createBigIntCoordinateScale } from "../charts/bigint-coordinate-scale";
import {
  formatExactPercentagePoints,
  formatFeasibilityBounds,
  formatFeasibilityStatus,
  formatPercentagePoints,
  formatRatioPercent,
  formatSatangToThb,
} from "../../lib/format";
import { formatInverseInterval, formatInverseStatus } from "../../lib/financial-presentation";
import { useAppLocale, type AppLocale } from "../../lib/app-locale";

type AnalysisResult = Extract<EvaluationResult, { analysisType: "ANALYSIS" }>;
type ComparisonResult = Extract<EvaluationResult, { analysisType: "COMPARISON" }>;
type FeasibilityResult = Extract<EvaluationResult, { analysisType: "FEASIBILITY" }>;
type InversePricingResult = Extract<EvaluationResult, { analysisType: "INVERSE_PRICING" }>;
type SensitivityResult = Extract<EvaluationResult, { analysisType: "SENSITIVITY" }>;
type FinancialTone = "positive" | "negative" | "neutral" | "unknown";

const FINANCIAL_TONE_TEXT: Record<FinancialTone, string> = {
  positive: "text-[var(--px-profit-text)]",
  negative: "text-[var(--px-negative-text)]",
  neutral: "text-[var(--px-muted)]",
  unknown: "text-[var(--px-unknown-text)]",
};

const FINANCIAL_TONE_BADGE: Record<FinancialTone, string> = {
  positive: "border-[var(--px-profit)]/30 bg-[var(--px-profit-soft)] text-[var(--px-profit-text)]",
  negative: "border-[var(--px-negative)]/30 bg-[var(--px-negative-soft)] text-[var(--px-negative-text)]",
  neutral: "border-[var(--px-border)] bg-[var(--px-canvas)] text-[var(--px-muted)]",
  unknown: "border-[var(--px-border)] bg-[var(--px-canvas)] text-[var(--px-unknown-text)]",
};

const AXIS_LABELS: Record<SensitivityAxis, string> = {
  UNIT_PRICE: "ราคาขายต่อชิ้น (THB)",
  UNIT_COST: "ต้นทุนต่อชิ้น (THB)",
  SALES_QUANTITY: "จำนวนขาย (ชิ้น)",
};

const AXIS_LABELS_EN: Record<SensitivityAxis, string> = {
  UNIT_PRICE: "Unit price (THB)",
  UNIT_COST: "Unit cost (THB)",
  SALES_QUANTITY: "Sales quantity (units)",
};

const TARGET_STATUS_LABELS: Record<"MET" | "NOT_MET" | "NOT_SELECTED", string> = {
  MET: "ถึงเป้า",
  NOT_MET: "ต่ำกว่าเป้า",
  NOT_SELECTED: "ไม่ระบุเป้า",
};

const TARGET_STATUS_LABELS_EN: Record<"MET" | "NOT_MET" | "NOT_SELECTED", string> = {
  MET: "Target met",
  NOT_MET: "Below target",
  NOT_SELECTED: "No target",
};

function formatAxisPoint(axis: SensitivityAxis, val: string | number, locale: AppLocale = "th") {
  if (axis === "SALES_QUANTITY") {
    return locale === "th"
      ? `${BigInt(String(val)).toLocaleString("th-TH")} ชิ้น`
      : `${BigInt(String(val)).toLocaleString("en-US")} units`;
  }
  return formatSatangToThb(String(val));
}

function formatCompactThb(valueThb: number, locale: AppLocale = "th") {
  const abs = Math.abs(valueThb);
  const sign = valueThb < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(abs >= 10_000 ? 0 : 1)}k`;
  return `${sign}${Math.round(abs).toLocaleString(locale === "th" ? "th-TH" : "en-US")}`;
}

function toneForAmount(satang: string | null): FinancialTone {
  if (satang === null) return "unknown";
  const value = BigInt(satang);
  return value > 0n ? "positive" : value < 0n ? "negative" : "neutral";
}

function coordinateToneColor(tone: FinancialTone, positiveColor: string) {
  if (tone === "negative") return "var(--px-negative)";
  if (tone === "neutral") return "var(--px-muted)";
  if (tone === "unknown") return "var(--px-unknown-text)";
  return positiveColor;
}

function formatChartNumber(value: number, locale: AppLocale = "th") {
  if (!Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000_000) return value.toExponential(2);
  if (abs >= 1_000) return formatCompactThb(value, locale);
  return new Intl.NumberFormat(locale === "th" ? "th-TH" : "en-US", { maximumFractionDigits: 2 }).format(value);
}

function tooltipDataIndex(params: unknown): number | null {
  const first = Array.isArray(params) ? params[0] : params;
  if (!first || typeof first !== "object" || !("dataIndex" in first)) return null;
  const index = (first as { dataIndex?: unknown }).dataIndex;
  return typeof index === "number" && Number.isInteger(index) ? index : null;
}

function escapeTooltipText(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]!);
}

export function FinancialCompositionBar({
  result,
  testId = "financial-composition-bar",
}: {
  result: AnalysisResult["result"];
  testId?: string;
}) {
  const { locale, isTh } = useAppLocale();
  const rev = BigInt(result.revenueSatang);
  const cogs = result.cogsSatang !== null ? BigInt(result.cogsSatang) : null;
  const gp = result.grossProfitSatang !== null ? BigInt(result.grossProfitSatang) : null;
  const marginTone = result.grossMargin === null ? "unknown" : toneForAmount(result.grossMargin.numerator);

  // Stacked breakdown bar (COGS + Positive GP = Revenue) when known & non-negative
  const canStack = rev > 0n && cogs !== null && gp !== null && gp >= 0n && cogs >= 0n;
  const cogsSharePct = canStack ? Math.min(100, Math.round(Number((cogs * 1000n) / rev) / 10)) : 0;
  const gpSharePct = canStack ? Math.max(0, 100 - cogsSharePct) : 0;
  const unknownLabel = isTh ? "ไม่ทราบ" : "Unknown";

  const rows: Array<{
    key: string;
    label: string;
    badge: string;
    valueText: string;
    satang: string | null;
    chartValue: bigint | null;
    chartColor: string;
    textClass: string;
    dotClass: string;
  }> = [
    {
      key: "revenue",
      label: isTh ? "รายได้ (Revenue)" : "Revenue",
      badge: "REV",
      valueText: formatSatangToThb(result.revenueSatang),
      satang: result.revenueSatang,
      chartValue: rev,
      chartColor: coordinateToneColor(toneForAmount(result.revenueSatang), "var(--px-revenue)"),
      textClass: toneForAmount(result.revenueSatang) === "negative" ? FINANCIAL_TONE_TEXT.negative : "text-[var(--px-revenue-text)]",
      dotClass: "bg-[var(--px-revenue)]",
    },
    {
      key: "cogs",
      label: isTh ? "ต้นทุนขาย (COGS)" : "COGS",
      badge: "COST",
      valueText: result.cogsSatang === null ? unknownLabel : formatSatangToThb(result.cogsSatang),
      satang: result.cogsSatang,
      chartValue: cogs,
      chartColor: coordinateToneColor(toneForAmount(result.cogsSatang), "var(--px-cost)"),
      textClass: result.cogsSatang === null ? "text-[var(--px-unknown-text)]" : "text-[var(--px-cost-text)]",
      dotClass: "bg-[var(--px-cost)]",
    },
    {
      key: "grossProfit",
      label: isTh ? "กำไรขั้นต้น (Gross Profit)" : "Gross Profit",
      badge: gp !== null && gp < 0n ? "LOSS" : "PROFIT",
      valueText: result.grossProfitSatang === null ? unknownLabel : formatSatangToThb(result.grossProfitSatang),
      satang: result.grossProfitSatang,
      chartValue: gp,
      chartColor: coordinateToneColor(toneForAmount(result.grossProfitSatang), "var(--px-profit)"),
      textClass:
        gp === null
          ? "text-[var(--px-unknown-text)]"
          : gp < 0n
            ? "text-[var(--px-negative-text)]"
            : "text-[var(--px-profit-text)]",
      dotClass: gp !== null && gp < 0n ? "bg-[var(--px-negative)]" : "bg-[var(--px-profit)]",
    },
  ];
  const coordinateScale = createBigIntCoordinateScale(rows.flatMap((row) => row.chartValue === null ? [] : [row.chartValue]), 2);
  const chartRows = rows.map((row) => ({
    ...row,
    coordinate: row.chartValue === null ? null : coordinateScale.toCoordinate(row.chartValue),
  }));
  const chartValues = chartRows.flatMap((row) => row.coordinate === null ? [] : [row.coordinate]);
  const chartMin = Math.min(0, ...chartValues);
  const chartMaxValue = Math.max(0, ...chartValues);
  const chartMax = chartMaxValue === 0 ? 1 : chartMaxValue;
  const option: PronexiaEChartsOption = {
    grid: { left: 12, right: 18, top: 14, bottom: 38, containLabel: true },
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      formatter: (params) => {
        const index = tooltipDataIndex(params);
        const row = index === null ? undefined : chartRows[index];
        return row ? `${escapeTooltipText(row.label)}<br/><strong>${escapeTooltipText(row.valueText)}</strong>` : "";
      },
    },
    xAxis: {
      type: "value",
      name: coordinateScale.axisName("THB"),
      nameLocation: "middle",
      nameGap: 26,
      min: chartMin,
      max: chartMax,
      axisLine: { lineStyle: { color: "var(--px-border-strong)" } },
      axisLabel: { color: "var(--px-muted)", formatter: (value) => formatChartNumber(Number(value), locale) },
      splitLine: { lineStyle: { color: "var(--px-border)" } },
    },
    yAxis: {
      type: "category",
      inverse: true,
      data: chartRows.map((row) => row.label),
      axisLine: { lineStyle: { color: "var(--px-border-strong)" } },
      axisTick: { show: false },
      axisLabel: { color: "var(--px-text)" },
    },
    series: [{
      name: isTh ? "มูลค่า" : "Amount",
      type: "bar",
      barMaxWidth: 18,
      data: chartRows.map((row) => ({
        value: row.coordinate,
        itemStyle: { color: row.chartColor },
      })),
      markLine: {
        silent: true,
        symbol: "none",
        lineStyle: { color: "var(--px-border-strong)", type: "dashed" },
        data: [{ xAxis: 0 }],
      },
    }],
  };

  return (
    <figure
      data-testid={testId}
      className="min-w-0 rounded-xl border border-[var(--px-border)] bg-[linear-gradient(180deg,var(--px-surface-raised)_0%,var(--px-surface)_100%)] p-4 sm:p-5"
    >
      <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-block size-2.5 rounded-full bg-[var(--px-revenue)] shadow-[0_0_8px_var(--px-revenue)]" />
          <span className="text-sm font-semibold text-[var(--px-ink)]">
            {isTh ? "โครงสร้างรายได้ ต้นทุน และกำไรขั้นต้น" : "Revenue, COGS, and Gross Profit Breakdown"}
          </span>
        </div>
        <span
          data-testid="financial-margin-tone"
          data-tone={marginTone}
          className={`rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${FINANCIAL_TONE_BADGE[marginTone]}`}
        >
          {isTh ? "มาร์จิน" : "Margin"}: {result.grossMargin ? formatRatioPercent(result.grossMargin) : (isTh ? "คำนวณไม่ได้" : "Not computable")}
        </span>
      </figcaption>

      {canStack && (
        <div className="mb-4 rounded-lg border border-[var(--px-border)] bg-[var(--px-canvas)] p-3">
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-[var(--px-muted)]">
            <span>{isTh ? "สัดส่วนต่อรายได้ 100%" : "Share of 100% revenue"}</span>
            <span className="font-mono tabular-nums">
              {isTh ? `ต้นทุน ${cogsSharePct}% · กำไรขั้นต้น ${gpSharePct}%` : `COGS ${cogsSharePct}% · Gross Profit ${gpSharePct}%`}
            </span>
          </div>
          <div className="flex h-4 w-full overflow-hidden rounded-full bg-[var(--px-surface)]">
            <div
              className="px-anim-bar h-full bg-gradient-to-r from-[var(--px-cost)] to-[#fbbf24] transition-all"
              style={{ width: `${cogsSharePct}%` }}
              title={isTh ? `ต้นทุนขาย ${cogsSharePct}%` : `COGS ${cogsSharePct}%`}
            />
            <div
              className="px-anim-bar h-full bg-gradient-to-r from-[var(--px-profit)] to-[#4ade80] transition-all"
              style={{ width: `${gpSharePct}%` }}
              title={isTh ? `กำไรขั้นต้น ${gpSharePct}%` : `Gross Profit ${gpSharePct}%`}
            />
          </div>
        </div>
      )}

      <div
        data-testid="financial-composition-plot"
        data-chart-point-count={chartRows.length}
        className="h-44 min-w-0"
      >
        <LazyEChartSurface
          option={option}
          ariaLabel={isTh
            ? `โครงสร้างการเงิน: รายได้ ${formatSatangToThb(result.revenueSatang)}, ต้นทุนขาย ${result.cogsSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.cogsSatang)}, กำไรขั้นต้น ${result.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.grossProfitSatang)}`
            : `Financial breakdown: Revenue ${formatSatangToThb(result.revenueSatang)}, COGS ${result.cogsSatang === null ? "Unknown" : formatSatangToThb(result.cogsSatang)}, Gross Profit ${result.grossProfitSatang === null ? "Unknown" : formatSatangToThb(result.grossProfitSatang)}`}
          className="h-full"
        />
      </div>
      <div data-testid="financial-composition-readout" className="mt-2 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <caption className="sr-only">
            {isTh ? "ค่าที่แสดงในกราฟโครงสร้างรายได้ ต้นทุน และกำไรขั้นต้น" : "Values shown in the revenue, COGS, and gross profit breakdown chart"}
          </caption>
          <thead className="sr-only"><tr><th scope="col">{isTh ? "รายการ" : "Metric"}</th><th scope="col">{isTh ? "จำนวน" : "Amount"}</th></tr></thead>
          <tbody>
            {chartRows.map((row) => (
              <tr key={row.key} data-testid="financial-composition-row" data-value-satang={row.satang ?? "unknown"} data-chart-coordinate={row.coordinate ?? "unknown"}>
                <th scope="row" className="py-1.5 pr-3 font-medium text-[var(--px-text)]">
                  <span className={`mr-2 inline-block size-2 rounded-full ${row.dotClass}`} />{row.label}
                </th>
                <td className={`whitespace-nowrap py-1.5 text-right font-mono font-semibold tabular-nums ${row.textClass}`}>{row.valueText}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

export function InventoryBalanceBar({
  salesQuantity,
  availableUnits,
  remainingStock,
  testId = "analysis-inventory-balance",
}: {
  salesQuantity: number;
  availableUnits: number;
  remainingStock: number;
  testId?: string;
}) {
  const { locale, isTh } = useAppLocale();
  if (availableUnits <= 0) return null;
  const numLocale = isTh ? "th-TH" : "en-US";
  const unitLabel = isTh ? "ชิ้น" : "units";
  const fillPct = Math.min(100, Math.round((salesQuantity / availableUnits) * 100));
  const isShortage = remainingStock < 0;
  const quantityScale = createBigIntCoordinateScale([
    BigInt(salesQuantity),
    BigInt(availableUnits),
  ]);
  const salesCoordinate = quantityScale.toCoordinate(BigInt(salesQuantity));
  const availableCoordinate = quantityScale.toCoordinate(BigInt(availableUnits));
  const quantityValues = [salesCoordinate, availableCoordinate];
  const quantityMin = Math.min(0, ...quantityValues);
  const quantityMax = Math.max(0, ...quantityValues, 1);
  const salesBarLabel = isTh ? "จำนวนขายที่สมมติ" : "Assumed sales";
  const stockBarLabel = isTh ? "สต็อกที่มี" : "Available stock";
  const option: PronexiaEChartsOption = {
    grid: { left: 12, right: 18, top: 8, bottom: 36, containLabel: true },
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      formatter: (params) => {
        const index = tooltipDataIndex(params);
        if (index === 0) return `${salesBarLabel}<br/><strong>${salesQuantity.toLocaleString(numLocale)} ${unitLabel}</strong>`;
        if (index === 1) return `${stockBarLabel}<br/><strong>${availableUnits.toLocaleString(numLocale)} ${unitLabel}</strong>`;
        return "";
      },
    },
    xAxis: {
      type: "value",
      name: quantityScale.axisName(unitLabel),
      nameLocation: "middle",
      nameGap: 24,
      min: quantityMin,
      max: quantityMax,
      axisLine: { lineStyle: { color: "var(--px-border-strong)" } },
      axisLabel: { color: "var(--px-muted)", formatter: (value) => formatChartNumber(Number(value), locale) },
      splitLine: { lineStyle: { color: "var(--px-border)" } },
    },
    yAxis: {
      type: "category",
      inverse: true,
      data: [salesBarLabel, stockBarLabel],
      axisLine: { lineStyle: { color: "var(--px-border-strong)" } },
      axisTick: { show: false },
      axisLabel: { color: "var(--px-text)" },
    },
    series: [{
      type: "bar",
      barMaxWidth: 16,
      data: [
        { value: salesCoordinate, itemStyle: { color: salesQuantity < 0 ? "var(--px-negative)" : "var(--px-inventory)" } },
        { value: availableCoordinate, itemStyle: { color: "var(--px-inventory)" } },
      ],
      markLine: {
        silent: true,
        symbol: "none",
        lineStyle: { color: "var(--px-border-strong)", type: "dashed" },
        data: [{ xAxis: 0 }],
      },
    }],
  };
  return (
    <figure
      data-testid={testId}
      className="min-w-0 rounded-xl border border-[var(--px-border)] bg-[linear-gradient(180deg,var(--px-surface-raised)_0%,var(--px-surface)_100%)] p-4"
    >
      <figcaption className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-[var(--px-ink)]">
        <span className="flex items-center gap-2">
          <span
            className={`inline-block size-2.5 rounded-full ${isShortage ? "bg-[var(--px-negative)]" : "bg-[var(--px-inventory)]"}`}
          />
          {isTh ? "สมดุลสต็อก (จำนวนขายเทียบสต็อกที่มี)" : "Inventory Balance (Sales vs Available Stock)"}
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${
            isShortage
              ? "bg-[var(--px-negative-soft)] text-[var(--px-negative-text)]"
              : "bg-[var(--px-inventory)]/15 text-[var(--px-inventory-text)]"
          }`}
        >
          {isShortage
            ? (isTh ? `ขาดสต็อก ${Math.abs(remainingStock).toLocaleString("th-TH")} ชิ้น` : `Shortage ${Math.abs(remainingStock).toLocaleString("en-US")} units`)
            : (isTh ? `คงเหลือ ${remainingStock.toLocaleString("th-TH")} ชิ้น (${100 - fillPct}%)` : `Remaining ${remainingStock.toLocaleString("en-US")} units (${100 - fillPct}%)`)}
        </span>
      </figcaption>
      <div
        data-testid={`${testId}-plot`}
        data-chart-point-count="2"
        className="h-32 min-w-0"
      >
        <LazyEChartSurface
          option={option}
          ariaLabel={isTh
            ? `จำนวนขายที่สมมติ ${salesQuantity.toLocaleString("th-TH")} ชิ้น จากสต็อกที่มี ${availableUnits.toLocaleString("th-TH")} ชิ้น; สต็อกคงเหลือ ${remainingStock.toLocaleString("th-TH")} ชิ้น`
            : `Assumed sales ${salesQuantity.toLocaleString("en-US")} units out of ${availableUnits.toLocaleString("en-US")} available units; remaining stock ${remainingStock.toLocaleString("en-US")} units`}
          className="h-full"
        />
      </div>
      <table data-testid={`${testId}-readout`} className="mt-2 w-full text-xs">
        <caption className="sr-only">{isTh ? "ค่าจำนวนขายและสต็อกที่แสดงในกราฟ" : "Sales and stock values shown in the chart"}</caption>
        <thead className="sr-only"><tr><th scope="col">{isTh ? "รายการ" : "Item"}</th><th scope="col">{isTh ? "จำนวน" : "Quantity"}</th></tr></thead>
        <tbody>
          <tr data-series-value={salesQuantity}>
            <th scope="row" className="py-1 text-left font-medium text-[var(--px-muted)]">{isTh ? `ขายสมมติ (${fillPct}%)` : `Assumed sales (${fillPct}%)`}</th>
            <td className="py-1 text-right font-mono tabular-nums text-[var(--px-ink)]">{salesQuantity.toLocaleString(numLocale)} {unitLabel}</td>
          </tr>
          <tr data-series-value={availableUnits}>
            <th scope="row" className="py-1 text-left font-medium text-[var(--px-muted)]">{stockBarLabel}</th>
            <td className="py-1 text-right font-mono tabular-nums text-[var(--px-ink)]">{availableUnits.toLocaleString(numLocale)} {unitLabel}</td>
          </tr>
          <tr data-series-value={remainingStock}>
            <th scope="row" className="py-1 text-left font-medium text-[var(--px-muted)]">{isTh ? "สต็อกคงเหลือ" : "Remaining stock"}</th>
            <td className={`py-1 text-right font-mono tabular-nums ${isShortage ? "text-[var(--px-negative-text)]" : "text-[var(--px-inventory-text)]"}`}>{remainingStock.toLocaleString(numLocale)} {unitLabel}</td>
          </tr>
        </tbody>
      </table>
    </figure>
  );
}

export function ComparisonVarianceChart({
  result,
  testId = "comparison-variance-chart",
  grossProfitOnly = false,
}: {
  result: ComparisonResult;
  testId?: string;
  grossProfitOnly?: boolean;
}) {
  const { locale, isTh } = useAppLocale();
  const unknownLabel = isTh ? "ไม่ทราบ" : "Unknown";
  const bRev = BigInt(result.baseline.revenueSatang);
  const sRev = BigInt(result.scenario.revenueSatang);
  const bGp = result.baseline.grossProfitSatang !== null ? BigInt(result.baseline.grossProfitSatang) : null;
  const sGp = result.scenario.grossProfitSatang !== null ? BigInt(result.scenario.grossProfitSatang) : null;

  const groups: Array<{
    key: "revenue" | "grossProfit";
    title: string;
    baselineVal: bigint | null;
    scenarioVal: bigint | null;
    baselineText: string;
    scenarioText: string;
    deltaText: string;
    deltaRelative: string | null;
    deltaTone: FinancialTone;
    baselineValue: bigint | null;
    scenarioValue: bigint | null;
    baselineColor: string;
    scenarioColor: string;
  }> = [
    {
      key: "revenue",
      title: isTh ? "รายได้ (Revenue)" : "Revenue",
      baselineVal: bRev,
      scenarioVal: sRev,
      baselineText: formatSatangToThb(result.baseline.revenueSatang),
      scenarioText: formatSatangToThb(result.scenario.revenueSatang),
      deltaText: formatSatangToThb(result.delta.revenueSatang),
      deltaRelative: result.delta.revenueRelative ? formatRatioPercent(result.delta.revenueRelative) : null,
      deltaTone: toneForAmount(result.delta.revenueSatang),
      baselineValue: bRev,
      scenarioValue: sRev,
      baselineColor: coordinateToneColor(toneForAmount(result.baseline.revenueSatang), "var(--px-muted)"),
      scenarioColor: coordinateToneColor(toneForAmount(result.scenario.revenueSatang), "var(--px-revenue)"),
    },
    {
      key: "grossProfit",
      title: isTh ? "กำไรขั้นต้น (Gross Profit)" : "Gross Profit",
      baselineVal: bGp,
      scenarioVal: sGp,
      baselineText: result.baseline.grossProfitSatang === null ? unknownLabel : formatSatangToThb(result.baseline.grossProfitSatang),
      scenarioText: result.scenario.grossProfitSatang === null ? unknownLabel : formatSatangToThb(result.scenario.grossProfitSatang),
      deltaText: result.delta.grossProfitSatang === null ? unknownLabel : formatSatangToThb(result.delta.grossProfitSatang),
      deltaRelative: result.delta.grossProfitRelative ? formatRatioPercent(result.delta.grossProfitRelative) : null,
      deltaTone: toneForAmount(result.delta.grossProfitSatang),
      baselineValue: bGp,
      scenarioValue: sGp,
      baselineColor: coordinateToneColor(toneForAmount(result.baseline.grossProfitSatang), "var(--px-muted)"),
      scenarioColor: coordinateToneColor(toneForAmount(result.scenario.grossProfitSatang), "var(--px-profit)"),
    },
  ];
  const visibleGroups = grossProfitOnly ? groups.filter((group) => group.key === "grossProfit") : groups;

  const comparisonValues = visibleGroups.flatMap((group) => [group.baselineValue, group.scenarioValue])
    .flatMap((value) => value === null ? [] : [value]);
  const coordinateScale = createBigIntCoordinateScale(comparisonValues, 2);
  const chartGroups = visibleGroups.map((group) => ({
    ...group,
    baselineCoordinate: group.baselineValue === null ? null : coordinateScale.toCoordinate(group.baselineValue),
    scenarioCoordinate: group.scenarioValue === null ? null : coordinateScale.toCoordinate(group.scenarioValue),
  }));
  const coordinates = chartGroups.flatMap((group) => [group.baselineCoordinate, group.scenarioCoordinate])
    .flatMap((value) => value === null ? [] : [value]);
  const coordinateMin = Math.min(0, ...coordinates);
  const coordinateMaxValue = Math.max(0, ...coordinates);
  const coordinateMax = coordinateMaxValue === 0 ? 1 : coordinateMaxValue;
  const chartDescription = grossProfitOnly
    ? (isTh
      ? `กำไรขั้นต้นฐาน ${chartGroups[0]?.baselineText ?? "ไม่ทราบ"}; ทางเลือก ${chartGroups[0]?.scenarioText ?? "ไม่ทราบ"}; ผลต่าง ${chartGroups[0]?.deltaText ?? "ไม่ทราบ"}`
      : `Baseline gross profit ${chartGroups[0]?.baselineText ?? "Unknown"}; scenario ${chartGroups[0]?.scenarioText ?? "Unknown"}; delta ${chartGroups[0]?.deltaText ?? "Unknown"}`)
    : (isTh
      ? `ผลต่างรายได้ ${formatSatangToThb(result.delta.revenueSatang)}, ผลต่างกำไรขั้นต้น ${result.delta.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.delta.grossProfitSatang)}`
      : `Revenue delta ${formatSatangToThb(result.delta.revenueSatang)}, gross profit delta ${result.delta.grossProfitSatang === null ? "Unknown" : formatSatangToThb(result.delta.grossProfitSatang)}`);
  const baselineLabel = isTh ? "ฐาน" : "Baseline";
  const scenarioLabel = isTh ? "ทางเลือก" : "Scenario";
  const option: PronexiaEChartsOption = {
    grid: { left: 18, right: 18, top: 14, bottom: 42, containLabel: true },
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      formatter: (params) => {
        const index = tooltipDataIndex(params);
        const group = index === null ? undefined : chartGroups[index];
        return group
          ? `${escapeTooltipText(group.title)}<br/>${baselineLabel}: <strong>${escapeTooltipText(group.baselineText)}</strong><br/>${scenarioLabel}: <strong>${escapeTooltipText(group.scenarioText)}</strong><br/>Δ: ${escapeTooltipText(group.deltaText)}`
          : "";
      },
    },
    xAxis: {
      type: "value",
      name: coordinateScale.axisName("THB"),
      nameLocation: "middle",
      nameGap: 28,
      min: coordinateMin,
      max: coordinateMax,
      axisLine: { lineStyle: { color: "var(--px-border-strong)" } },
      axisLabel: { color: "var(--px-muted)", formatter: (value) => formatChartNumber(Number(value), locale) },
      splitLine: { lineStyle: { color: "var(--px-border)" } },
    },
    yAxis: {
      type: "category",
      inverse: true,
      data: chartGroups.map((group) => group.title),
      axisLine: { lineStyle: { color: "var(--px-border-strong)" } },
      axisTick: { show: false },
      axisLabel: { color: "var(--px-text)" },
    },
    series: [
      {
        name: baselineLabel,
        type: "bar",
        barMaxWidth: 14,
        data: chartGroups.map((group) => ({ value: group.baselineCoordinate, itemStyle: { color: group.baselineColor } })),
        markLine: {
          silent: true,
          symbol: "none",
          lineStyle: { color: "var(--px-border-strong)", type: "dashed" },
          data: [{ xAxis: 0 }],
        },
      },
      {
        name: scenarioLabel,
        type: "bar",
        barMaxWidth: 14,
        data: chartGroups.map((group) => ({ value: group.scenarioCoordinate, itemStyle: { color: group.scenarioColor } })),
      },
    ],
  };

  return (
    <figure
      data-testid={testId}
      className="rounded-xl border border-[var(--px-border)] bg-[linear-gradient(180deg,var(--px-surface-raised)_0%,var(--px-surface)_100%)] p-4 sm:p-5"
    >
      <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-semibold text-[var(--px-ink)]">
          <span className="inline-block size-2.5 rounded-full bg-[var(--px-profit)]" />
          {grossProfitOnly
            ? (isTh ? "กำไรขั้นต้น · ฐานเทียบทางเลือก" : "Gross Profit · Baseline vs Scenario")
            : (isTh ? "เปรียบเทียบฐานกับทางเลือก (Baseline vs Scenario)" : "Baseline vs Scenario Comparison")}
        </span>
        {!grossProfitOnly && result.delta.grossMarginPercentagePoints && (
          <span
            className="rounded-full border border-[var(--px-profit)] bg-[var(--px-profit-surface)] px-2.5 py-0.5 font-mono text-xs tabular-nums text-[var(--px-profit-text)]"
            title={formatExactPercentagePoints(result.delta.grossMarginPercentagePoints)}
          >
            {isTh ? "Δ มาร์จิน" : "Δ Margin"}: {formatPercentagePoints(result.delta.grossMarginPercentagePoints, locale)}
          </span>
        )}
      </figcaption>
      <div
        data-testid="comparison-variance-plot"
        data-chart-point-count={chartGroups.length * 2}
        className="h-44 min-w-0"
      >
        <LazyEChartSurface
          option={option}
          ariaLabel={isTh ? `เปรียบเทียบฐานกับทางเลือก: ${chartDescription}` : `Baseline vs Scenario comparison: ${chartDescription}`}
          className="h-full"
        />
      </div>
      <div data-testid="comparison-variance-readout" className="mt-2 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <caption className="sr-only">
            {isTh ? "ค่าฐาน ค่าทางเลือก และผลต่างที่แสดงในกราฟเปรียบเทียบ" : "Baseline, scenario, and delta values shown in the comparison chart"}
          </caption>
          <thead>
            <tr className="border-b border-[var(--px-border)] text-[var(--px-muted)]">
              <th scope="col" className="py-1.5 pr-3">{isTh ? "รายการ" : "Metric"}</th>
              <th scope="col" className="px-2 py-1.5 text-right">{baselineLabel}</th>
              <th scope="col" className="px-2 py-1.5 text-right">{scenarioLabel}</th>
              <th scope="col" className="pl-2 py-1.5 text-right">{isTh ? "ผลต่าง" : "Delta"}</th>
            </tr>
          </thead>
          <tbody>
            {chartGroups.map((group) => (
              <tr key={group.key} data-testid="comparison-variance-row" data-baseline-satang={group.baselineValue?.toString() ?? "unknown"} data-scenario-satang={group.scenarioValue?.toString() ?? "unknown"} data-chart-baseline={group.baselineCoordinate ?? "unknown"} data-chart-scenario={group.scenarioCoordinate ?? "unknown"}>
                <th scope="row" className="py-1.5 pr-3 font-medium text-[var(--px-text)]">{group.title}</th>
                <td className="whitespace-nowrap px-2 py-1.5 text-right font-mono tabular-nums text-[var(--px-muted)]">{group.baselineText}</td>
                <td className="whitespace-nowrap px-2 py-1.5 text-right font-mono tabular-nums text-[var(--px-ink)]">{group.scenarioText}</td>
                <td className="whitespace-nowrap pl-2 py-1.5 text-right">
                  <span data-testid={`comparison-delta-${group.key}`} data-tone={group.deltaTone} className={`font-mono font-semibold tabular-nums ${FINANCIAL_TONE_TEXT[group.deltaTone]}`}>
                    Δ {group.deltaText}{group.deltaRelative ? ` (${group.deltaRelative})` : ""}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--px-border)] pt-2 text-[10px] text-[var(--px-muted)]">
        <span className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1"><span className="inline-block size-2 rounded-sm bg-[var(--px-muted)]" /> {baselineLabel}</span>
          {!grossProfitOnly && <span className="inline-flex items-center gap-1"><span className="inline-block size-2 rounded-sm bg-[var(--px-revenue)]" /> {isTh ? "รายได้ทางเลือก" : "Scenario revenue"}</span>}
          {grossProfitOnly && <span className="inline-flex items-center gap-1"><span className="inline-block size-2 rounded-sm bg-[var(--px-profit)]" /> {isTh ? "กำไรขั้นต้นทางเลือก" : "Scenario gross profit"}</span>}
          <span className="inline-flex items-center gap-1"><span className="inline-block size-2 rounded-sm bg-[var(--px-profit)]" /> {isTh ? "กำไรบวก" : "Positive profit"}</span>
          <span className="inline-flex items-center gap-1"><span className="inline-block size-2 rounded-sm bg-[var(--px-negative)]" /> {isTh ? "ขาดทุน" : "Loss"}</span>
        </span>
        <span className="font-mono">{isTh ? "เส้นกลาง = 0 THB" : "Zero line = 0 THB"}</span>
      </div>
    </figure>
  );
}

export function QuantityBoundsVisualizer({
  result,
  testId = "feasibility-bounds-visualizer",
}: {
  result: FeasibilityResult;
  testId?: string;
}) {
  const { locale, isTh } = useAppLocale();
  const statusLabel = formatFeasibilityStatus(result, locale);
  const boundsLabel = formatFeasibilityBounds(result, locale);
  const kind = result.bounds.kind;
  const unitLabel = isTh ? "ชิ้น" : "units";

  // Proportional SVG number-line geometry using exact BigInt scaling
  const minBig = kind === "FINITE" || kind === "UNBOUNDED" ? BigInt(result.bounds.minimum) : 0n;
  const maxBig = kind === "FINITE" ? BigInt(result.bounds.maximum) : minBig * 2n > 100n ? minBig * 2n : 100n;
  const rawDomain = maxBig + maxBig / 5n;
  const domainMax = rawDomain > 10n ? rawDomain : 10n;
  const xScale = (v: bigint) => {
    if (v <= 0n || domainMax <= 0n) return 32;
    const clamped = v > domainMax ? domainMax : v;
    const ratio = Number((clamped * 10_000n) / domainMax) / 10_000;
    return 32 + ratio * 456;
  };
  const formatExactQty = (v: bigint) => v.toLocaleString(isTh ? "th-TH" : "en-US");

  return (
    <figure
      data-testid={testId}
      className="rounded-xl border border-[var(--px-border)] bg-[linear-gradient(180deg,var(--px-surface-raised)_0%,var(--px-surface)_100%)] p-4 sm:p-5"
    >
      <figcaption className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-[var(--px-ink)]">
        <span className="flex items-center gap-2">
          <span className="inline-block size-2.5 rounded-full bg-[var(--px-profit)]" />
          {isTh ? "ช่วงจำนวนขายที่เป็นไปได้ (Quantity Feasibility)" : "Feasible Sales Quantity Range"}
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
            result.status === "INFEASIBLE"
              ? "bg-[var(--px-negative-soft)] text-[var(--px-negative-text)]"
              : result.status === "PARTIAL"
                ? "bg-[var(--px-canvas)] text-[var(--px-unknown-text)]"
                : "bg-[var(--px-profit-soft)] text-[var(--px-profit-text)]"
          }`}
        >
          {statusLabel}
        </span>
      </figcaption>
      <div
        role="img"
        aria-label={isTh ? `สถานะเป้าหมาย ${statusLabel}; ช่วงจำนวนที่เป็นไปได้: ${boundsLabel}` : `Target status: ${statusLabel}; feasible quantity range: ${boundsLabel}`}
        className="mt-2"
      >
        <svg viewBox="0 0 520 68" className="h-16 w-full">
          <line x1="32" y1="30" x2="488" y2="30" stroke="var(--px-border-strong)" strokeWidth="4" strokeLinecap="round" />
          <text x="32" y="54" fill="var(--px-muted)" fontSize="10" fontFamily="monospace">0 {unitLabel}</text>
          {kind === "FINITE" && (
            <>
              <line
                x1={xScale(minBig)}
                y1="30"
                x2={Math.max(xScale(minBig) + 4, xScale(maxBig))}
                y2="30"
                stroke="var(--px-profit)"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <circle cx={xScale(minBig)} cy="30" r="5" fill="var(--px-profit)" stroke="var(--px-surface)" strokeWidth="1.5" />
              <circle cx={xScale(maxBig)} cy="30" r="5" fill="var(--px-profit)" stroke="var(--px-surface)" strokeWidth="1.5" />
            </>
          )}
          {kind === "UNBOUNDED" && (
            <>
              <line
                x1={xScale(minBig)}
                y1="30"
                x2="484"
                y2="30"
                stroke="var(--px-profit)"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <circle cx={xScale(minBig)} cy="30" r="5" fill="var(--px-profit)" stroke="var(--px-surface)" strokeWidth="1.5" />
              <text x={xScale(minBig)} y="15" textAnchor="middle" fill="var(--px-profit-text)" fontSize="10" fontFamily="monospace">
                ≥ {formatExactQty(minBig)}
              </text>
              <text x="488" y="54" textAnchor="end" fill="var(--px-profit-text)" fontSize="11" fontFamily="monospace">→ ∞</text>
            </>
          )}
          {kind === "EMPTY" && (
            <line x1="32" y1="30" x2="488" y2="30" stroke="var(--px-negative)" strokeWidth="6" strokeDasharray="6 6" />
          )}
          {kind === "UNKNOWN" && (
            <line x1="32" y1="30" x2="488" y2="30" stroke="var(--px-unknown-text)" strokeWidth="6" strokeDasharray="4 4" />
          )}
        </svg>
        {kind === "FINITE" && (
          <div className="mt-1 grid min-w-0 grid-cols-1 gap-x-4 gap-y-1 font-mono text-xs tabular-nums text-[var(--px-muted)] sm:grid-cols-2">
            <span className="min-w-0 break-all">{isTh ? "ขั้นต่ำ" : "Min"}: {formatExactQty(minBig)} {unitLabel}</span>
            <span className="min-w-0 break-all sm:text-right">{isTh ? "ขั้นสูง" : "Max"}: {formatExactQty(maxBig)} {unitLabel}</span>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs tabular-nums text-[var(--px-muted)]">
          <span>{isTh ? "รูปแบบช่วง" : "Interval kind"}: {kind}</span>
          <span className="font-semibold text-[var(--px-ink)]">{boundsLabel}</span>
        </div>
      </div>
    </figure>
  );
}

export function PriceIntervalVisualizer({
  result,
  testId = "inverse-price-interval-visualizer",
}: {
  result: InversePricingResult;
  testId?: string;
}) {
  const { locale, isTh } = useAppLocale();
  const statusLabel = formatInverseStatus(result, locale);
  const businessLabel = formatInverseInterval(result.businessPriceInterval, locale);
  const supportedLabel = formatInverseInterval(result.supportedPriceInterval, locale);
  const requiredLabel =
    result.minimumRequiredUnitPriceSatang === null
      ? (isTh ? "ยังระบุไม่ได้" : "Not determinable")
      : formatSatangToThb(result.minimumRequiredUnitPriceSatang);

  // Proportional number-line scale across all known satang endpoints
  const endpoints: bigint[] = [];
  if (result.businessPriceInterval.kind === "FINITE") {
    endpoints.push(BigInt(result.businessPriceInterval.minimum.satang), BigInt(result.businessPriceInterval.maximum.satang));
  } else if (result.businessPriceInterval.kind === "UNBOUNDED") {
    endpoints.push(BigInt(result.businessPriceInterval.minimum.satang));
  }
  if (result.supportedPriceInterval.kind === "FINITE") {
    endpoints.push(BigInt(result.supportedPriceInterval.minimum.satang), BigInt(result.supportedPriceInterval.maximum.satang));
  }
  if (result.minimumRequiredUnitPriceSatang !== null) {
    endpoints.push(BigInt(result.minimumRequiredUnitPriceSatang));
  }
  const maxEp = endpoints.reduce((m, v) => (v > m ? v : m), 100n);
  const domainMax = maxEp + maxEp / 5n;
  const xFor = (satang: bigint) =>
    28 + (Number((satang * 10_000n) / (domainMax > 0n ? domainMax : 1n)) / 10_000) * 464;

  const reqX = result.minimumRequiredUnitPriceSatang !== null ? xFor(BigInt(result.minimumRequiredUnitPriceSatang)) : null;

  return (
    <figure
      data-testid={testId}
      className="rounded-xl border border-[var(--px-border)] bg-[linear-gradient(180deg,var(--px-surface-raised)_0%,var(--px-surface)_100%)] p-4 sm:p-5"
    >
      <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-[var(--px-ink)]">
        <span className="flex items-center gap-2">
          <span className="inline-block size-2.5 rounded-full bg-[var(--px-inventory)]" />
          {isTh ? "ช่วงราคาตามเป้ากำไร (Business vs Supported Price Interval)" : "Target-Profit Price Interval (Business vs Supported)"}
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
            result.status === "INFEASIBLE"
              ? "bg-[var(--px-negative-soft)] text-[var(--px-negative-text)]"
              : result.status === "PARTIAL"
                ? "bg-[var(--px-canvas)] text-[var(--px-unknown-text)]"
                : "bg-[var(--px-profit-soft)] text-[var(--px-profit-text)]"
          }`}
        >
          {statusLabel}
        </span>
      </figcaption>
      <div
        role="img"
        aria-label={isTh
          ? `ช่วงราคาตามกรอบธุรกิจ: ${businessLabel}; ช่วงราคาที่ระบบรองรับ: ${supportedLabel}; ราคาขั้นต่ำจากเป้ากำไร: ${requiredLabel}`
          : `Business price interval: ${businessLabel}; supported price interval: ${supportedLabel}; minimum required price from profit target: ${requiredLabel}`}
        className="space-y-3 text-xs"
      >
        <svg viewBox="0 0 520 82" className="h-20 w-full">
          {/* Business interval track */}
          <line x1="28" y1="24" x2="492" y2="24" stroke="var(--px-border)" strokeWidth="4" strokeLinecap="round" />
          {result.businessPriceInterval.kind === "FINITE" && (
            <line
              x1={xFor(BigInt(result.businessPriceInterval.minimum.satang))}
              y1="24"
              x2={Math.max(
                xFor(BigInt(result.businessPriceInterval.minimum.satang)) + 4,
                xFor(BigInt(result.businessPriceInterval.maximum.satang)),
              )}
              y2="24"
              stroke="var(--px-revenue)"
              strokeWidth="8"
              strokeLinecap="round"
            />
          )}
          {result.businessPriceInterval.kind === "UNBOUNDED" && (
            <line
              x1={xFor(BigInt(result.businessPriceInterval.minimum.satang))}
              y1="24"
              x2="490"
              y2="24"
              stroke="var(--px-revenue)"
              strokeWidth="8"
              strokeLinecap="round"
            />
          )}

          {/* Supported interval track */}
          <line x1="28" y1="54" x2="492" y2="54" stroke="var(--px-border)" strokeWidth="4" strokeLinecap="round" />
          {result.supportedPriceInterval.kind === "FINITE" && (
            <line
              x1={xFor(BigInt(result.supportedPriceInterval.minimum.satang))}
              y1="54"
              x2={Math.max(
                xFor(BigInt(result.supportedPriceInterval.minimum.satang)) + 4,
                xFor(BigInt(result.supportedPriceInterval.maximum.satang)),
              )}
              y2="54"
              stroke="var(--px-profit)"
              strokeWidth="8"
              strokeLinecap="round"
            />
          )}

          {/* Required price vertical marker */}
          {reqX !== null && (
            <>
              <line x1={reqX} y1="10" x2={reqX} y2="68" stroke="var(--px-profit)" strokeWidth="2" strokeDasharray="3 3" />
              <circle cx={reqX} cy="39" r="4.5" fill="var(--px-profit)" stroke="var(--px-surface)" strokeWidth="1.5" />
            </>
          )}

          <text x="28" y="77" fill="var(--px-muted)" fontSize="9.5" fontFamily="monospace">0 THB</text>
          <text x="492" y="77" textAnchor="end" fill="var(--px-muted)" fontSize="9.5" fontFamily="monospace">
            {formatCompactThb(Number(domainMax) / 100, locale)} THB
          </text>
        </svg>

        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-[var(--px-border)] bg-[var(--px-canvas)] px-3 py-2">
            <span className="flex items-center gap-1.5 text-[11px] text-[var(--px-muted)]">
              <span className="inline-block size-2 rounded-full bg-[var(--px-revenue)]" />
              {isTh ? "กรอบราคาธุรกิจ" : "Business price bounds"} ({result.businessPriceInterval.kind})
            </span>
            <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[var(--px-ink)]">{businessLabel}</p>
          </div>
          <div className="rounded-lg border border-[var(--px-border)] bg-[var(--px-canvas)] px-3 py-2">
            <span className="flex items-center gap-1.5 text-[11px] text-[var(--px-muted)]">
              <span className="inline-block size-2 rounded-full bg-[var(--px-profit)]" />
              {isTh ? "แถบช่วงราคาระบบ" : "Supported price interval"} ({result.supportedPriceInterval.kind})
            </span>
            <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[var(--px-ink)]">{supportedLabel}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--px-profit)]/30 bg-[var(--px-profit-surface)] px-3 py-2 font-mono text-[11px] tabular-nums">
          <span className="text-[var(--px-profit-text)]">
            ● {isTh ? "ราคาขั้นต่ำจากเป้ากำไร" : "Minimum price for profit target"}: {requiredLabel}
          </span>
          <span className="font-semibold text-[var(--px-profit-text)]">
            {isTh ? "แนะนำขั้นต่ำ" : "Recommended minimum"}:{" "}
            {result.recommendedUnitPriceSatang === null
              ? (isTh ? "ไม่มีราคาที่ระบบแสดงได้" : "No displayable price")
              : formatSatangToThb(result.recommendedUnitPriceSatang)}
          </span>
        </div>
      </div>
    </figure>
  );
}

export function SensitivityNumericChart({
  result,
  testId = "sensitivity-chart",
  inspectorTestId,
}: {
  result: SensitivityResult;
  testId?: string;
  inspectorTestId?: string;
}) {
  const { locale, isTh } = useAppLocale();
  const axisLabels = isTh ? AXIS_LABELS : AXIS_LABELS_EN;
  const targetStatusLabels = isTh ? TARGET_STATUS_LABELS : TARGET_STATUS_LABELS_EN;
  const unknownLabel = isTh ? "ไม่ทราบ" : "Unknown";
  const notComputableLabel = isTh ? "คำนวณไม่ได้" : "Not computable";
  const baselineSuffix = isTh ? " (ฐาน)" : " (Baseline)";
  const baselineIdx = Math.max(0, result.points.findIndex((point) => point.isBaseline));
  const [selectedIdx, setSelectedIdx] = useState(baselineIdx);
  const activeIdx = result.points.length > 0 && selectedIdx < result.points.length ? selectedIdx : baselineIdx;
  const activePoint = result.points[activeIdx];
  const axisValues = result.points.map((point) => BigInt(String(point.axisValue)));
  const axisDecimals = result.axis === "SALES_QUANTITY" ? 0 : 2;
  const xScale = createBigIntCoordinateScale(axisValues, axisDecimals);
  const grossProfitValues = result.points.flatMap((point) =>
    point.result.grossProfitSatang === null ? [] : [BigInt(point.result.grossProfitSatang)],
  );
  const targetSatang = result.minimumGrossProfitSatang === null ? null : BigInt(result.minimumGrossProfitSatang);
  const yScale = createBigIntCoordinateScale([
    ...grossProfitValues,
    ...(targetSatang === null ? [] : [targetSatang]),
    0n,
  ], 2);
  const minAxisValue = axisValues.reduce((min, value) => value < min ? value : min, axisValues[0] ?? 0n);
  const maxAxisValue = axisValues.reduce((max, value) => value > max ? value : max, axisValues[0] ?? 0n);
  const xMin = xScale.toCoordinate(minAxisValue);
  const xMax = xScale.toCoordinate(maxAxisValue);
  const chartPoints = result.points.map((point, index) => ({
    point,
    index,
    x: xScale.toCoordinate(axisValues[index] ?? 0n),
    y: point.result.grossProfitSatang === null ? null : yScale.toCoordinate(BigInt(point.result.grossProfitSatang)),
    tone: toneForAmount(point.result.grossProfitSatang),
  }));
  const grossProfitCoordinates = chartPoints.flatMap((point) => point.y === null ? [] : [point.y]);
  const targetCoordinate = targetSatang === null ? null : yScale.toCoordinate(targetSatang);
  const yMin = Math.min(0, ...grossProfitCoordinates, ...(targetCoordinate === null ? [] : [targetCoordinate]));
  const yMax = Math.max(0, ...grossProfitCoordinates, ...(targetCoordinate === null ? [] : [targetCoordinate]));
  const markLines: Array<{
    yAxis: number;
    name: string;
    lineStyle?: { color: string; type?: "solid" | "dashed"; width?: number };
    label?: { formatter: string; color: string; position?: "insideStartTop" | "insideEndTop" };
  }> = [{
    yAxis: 0,
    name: "0 THB",
    lineStyle: { color: "var(--px-border-strong)", type: "dashed" },
    label: { formatter: "0 THB", color: "var(--px-muted)", position: "insideStartTop" },
  }];
  if (targetCoordinate !== null) {
    const targetLabel = `${isTh ? "เป้า" : "Target"} ${formatSatangToThb(result.minimumGrossProfitSatang!)}`;
    markLines.push({
      yAxis: targetCoordinate,
      name: targetLabel,
      lineStyle: { color: "var(--px-profit)", type: "dashed", width: 2 },
      label: { formatter: targetLabel, color: "var(--px-profit-text)", position: "insideEndTop" },
    });
  }
  const option: PronexiaEChartsOption = {
    grid: { left: 18, right: 22, top: 18, bottom: 50, containLabel: true },
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "line" },
      formatter: (params) => {
        const index = tooltipDataIndex(params);
        const point = index === null ? undefined : result.points[index];
        return point
          ? `${escapeTooltipText(formatAxisPoint(result.axis, point.axisValue, locale))}<br/>${isTh ? "กำไรขั้นต้น" : "Gross profit"}: <strong>${escapeTooltipText(point.result.grossProfitSatang === null ? unknownLabel : formatSatangToThb(point.result.grossProfitSatang))}</strong><br/>${isTh ? "มาร์จิน" : "Margin"}: ${escapeTooltipText(point.result.grossMargin === null ? notComputableLabel : formatRatioPercent(point.result.grossMargin))} · ${targetStatusLabels[point.targetStatus]}`
          : "";
      },
    },
    xAxis: {
      type: "value",
      name: xScale.axisName(result.axis === "SALES_QUANTITY" ? (isTh ? "ชิ้น" : "units") : "THB"),
      nameLocation: "middle",
      nameGap: 32,
      ...(xMin !== xMax ? { min: xMin, max: xMax } : {}),
      axisLine: { lineStyle: { color: "var(--px-border-strong)" } },
      axisLabel: { color: "var(--px-muted)", formatter: (value) => formatChartNumber(Number(value), locale) },
      splitLine: { lineStyle: { color: "var(--px-border)" } },
    },
    yAxis: {
      type: "value",
      name: yScale.axisName("THB"),
      nameLocation: "middle",
      nameGap: 56,
      ...(yMin !== yMax ? { min: yMin, max: yMax } : {}),
      axisLine: { lineStyle: { color: "var(--px-border-strong)" } },
      axisLabel: { color: "var(--px-muted)", formatter: (value) => formatChartNumber(Number(value), locale) },
      splitLine: { lineStyle: { color: "var(--px-border)" } },
    },
    series: [{
      name: isTh ? "กำไรขั้นต้น" : "Gross profit",
      type: "line",
      data: chartPoints.map(({ x, y, point, tone }) => ({
        value: [x, y],
        itemStyle: {
          color: coordinateToneColor(tone, "var(--px-profit)"),
          borderColor: point.isBaseline ? "var(--px-active-fill)" : "var(--px-surface)",
          borderWidth: point.isBaseline ? 2 : 1,
        },
      })),
      connectNulls: false,
      showSymbol: true,
      symbol: "circle",
      symbolSize: 6,
      lineStyle: { color: "var(--px-ink)", width: 2 },
      areaStyle: { color: "var(--px-ink)", opacity: 0.07 },
      markLine: { silent: true, symbol: "none", data: markLines },
    }],
  };
  const activeGpTone = activePoint ? toneForAmount(activePoint.result.grossProfitSatang) : "unknown";

  return (
    <figure
      className="min-w-0 rounded-xl border border-[var(--px-border)] bg-[linear-gradient(180deg,var(--px-surface-raised)_0%,var(--px-surface)_100%)] p-4 sm:p-5"
      data-testid={testId}
      data-axis-scale="numeric"
      data-y-domain-min={yMin}
      data-y-domain-max={yMax}
      data-unknown-point-count={chartPoints.filter((point) => point.y === null).length}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <figcaption className="flex items-center gap-2 text-sm font-semibold text-[var(--px-ink)]">
            <span className="inline-block size-2.5 rounded-full bg-[var(--px-ink)]" />
            {isTh ? `กราฟความอ่อนไหวของกำไรขั้นต้น (${axisLabels[result.axis]})` : `Gross Profit Sensitivity (${axisLabels[result.axis]})`}
          </figcaption>
          <p className="mt-1 text-xs text-[var(--px-muted)]">
            {isTh
              ? "แกนแนวนอนแสดงระยะตามค่าตัวเลขจริง (numeric scale) · แกนแนวตั้ง: กำไรขั้นต้น (THB)"
              : "Horizontal axis uses true numeric spacing (numeric scale) · Vertical axis: Gross Profit (THB)"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--px-muted)]">
          <span className="inline-flex items-center gap-1"><span className="inline-block size-2.5 rounded-full bg-[var(--px-profit)]" /> {isTh ? "กำไรบวก" : "Positive profit"}</span>
          <span className="inline-flex items-center gap-1"><span className="inline-block size-2.5 rounded-full bg-[var(--px-muted)]" /> {isTh ? "กำไรศูนย์" : "Zero profit"}</span>
          <span className="inline-flex items-center gap-1"><span className="inline-block size-2.5 rounded-full bg-[var(--px-negative)]" /> {isTh ? "ขาดทุน" : "Loss"}</span>
          <span className="inline-flex items-center gap-1"><span className="inline-block size-2.5 rounded-full bg-[var(--px-unknown-text)]" /> {unknownLabel}</span>
        </div>
      </div>

      {result.points.length > 0 ? (
        <>
          <div data-testid="sensitivity-numeric-plot" data-chart-point-count={chartPoints.length} className="mt-3 h-60 min-w-0">
            <LazyEChartSurface
              option={option}
              ariaLabel={isTh
                ? `กราฟความอ่อนไหว ${result.points.length} จุด ตามแกนตัวเลขจริง ${axisLabels[result.axis]}`
                : `Sensitivity chart with ${result.points.length} points on numeric axis ${axisLabels[result.axis]}`}
              className="h-full"
            />
          </div>
          <div className="mt-3">
            <label htmlFor={`${testId}-point-select`} className="mr-2 text-xs font-medium text-[var(--px-text)]">
              {isTh ? "จุดที่ตรวจสอบ" : "Inspected point"}
            </label>
            <select
              id={`${testId}-point-select`}
              value={activeIdx}
              onChange={(event) => setSelectedIdx(Number(event.currentTarget.value))}
              className="max-w-full rounded-md border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] px-2 py-1.5 text-xs text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
            >
              {result.points.map((point, index) => (
                <option key={`${String(point.axisValue)}-${index}`} value={index}>
                  {formatAxisPoint(result.axis, point.axisValue, locale)}{point.isBaseline ? baselineSuffix : ""} · {point.result.grossProfitSatang === null ? unknownLabel : formatSatangToThb(point.result.grossProfitSatang)} · {targetStatusLabels[point.targetStatus]}
                </option>
              ))}
            </select>
          </div>
          <div data-testid="sensitivity-points-readout" className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <caption className="sr-only">
                {isTh ? "ค่าทุกจุดที่แสดงในกราฟความอ่อนไหว" : "All points shown in the sensitivity chart"}
              </caption>
              <thead>
                <tr className="border-b border-[var(--px-border)] text-[var(--px-muted)]">
                  <th scope="col" className="py-1.5 pr-3">{axisLabels[result.axis]}</th>
                  <th scope="col" className="px-2 py-1.5 text-right">{isTh ? "กำไรขั้นต้น" : "Gross profit"}</th>
                  <th scope="col" className="px-2 py-1.5 text-right">{isTh ? "มาร์จิน" : "Margin"}</th>
                  <th scope="col" className="pl-2 py-1.5 text-right">{isTh ? "สถานะเป้า" : "Target status"}</th>
                </tr>
              </thead>
              <tbody>
                {chartPoints.map(({ point, index, x, y, tone }) => (
                  <tr
                    key={`${String(point.axisValue)}-${index}`}
                    data-testid="sensitivity-point-row"
                    data-profit-sign={tone}
                    data-target-status={point.targetStatus}
                    data-axis-value={String(point.axisValue)}
                    data-gross-profit-satang={point.result.grossProfitSatang ?? "unknown"}
                    data-chart-x={x}
                    data-chart-y={y ?? "unknown"}
                  >
                    <th scope="row" className="whitespace-nowrap py-1.5 pr-3 font-medium text-[var(--px-text)]">
                      {formatAxisPoint(result.axis, point.axisValue, locale)}{point.isBaseline ? baselineSuffix : ""}
                    </th>
                    <td className={`whitespace-nowrap px-2 py-1.5 text-right font-mono tabular-nums ${FINANCIAL_TONE_TEXT[tone]}`}>
                      {point.result.grossProfitSatang === null ? unknownLabel : formatSatangToThb(point.result.grossProfitSatang)}
                    </td>
                    <td className="whitespace-nowrap px-2 py-1.5 text-right font-mono tabular-nums text-[var(--px-muted)]">
                      {point.result.grossMargin === null ? notComputableLabel : formatRatioPercent(point.result.grossMargin)}
                    </td>
                    <td className="whitespace-nowrap pl-2 py-1.5 text-right text-[var(--px-muted)]">{targetStatusLabels[point.targetStatus]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="mt-3 text-xs text-[var(--px-muted)]">
          {isTh ? "ไม่มีจุดความอ่อนไหวสำหรับแสดงกราฟ" : "No sensitivity points to display"}
        </p>
      )}

      {activePoint && (
        <div
          data-testid={inspectorTestId ?? `${testId}-inspector`}
          aria-live="polite"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--px-border)] bg-[var(--px-canvas)] px-3.5 py-2.5 text-xs"
        >
          <span className="font-semibold text-[var(--px-ink)]">
            {formatAxisPoint(result.axis, activePoint.axisValue, locale)}
            {activePoint.isBaseline ? baselineSuffix : ""}
          </span>
          <span
            data-profit-sign={activeGpTone}
            className={`font-mono font-semibold tabular-nums ${FINANCIAL_TONE_TEXT[activeGpTone]}`}
          >
            {isTh ? "กำไรขั้นต้น" : "Gross profit"}:{" "}
            {activePoint.result.grossProfitSatang !== null ? formatSatangToThb(activePoint.result.grossProfitSatang) : unknownLabel}
          </span>
          <span className="font-mono tabular-nums text-[var(--px-muted)]">
            {isTh ? "มาร์จิน" : "Margin"}: {activePoint.result.grossMargin !== null ? formatRatioPercent(activePoint.result.grossMargin) : notComputableLabel} ·{" "}
            {targetStatusLabels[activePoint.targetStatus]}
          </span>
        </div>
      )}
    </figure>
  );
}
