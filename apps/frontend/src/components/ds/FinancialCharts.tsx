"use client";

import { useId, useState } from "react";
import type { EvaluationResult, SensitivityAxis } from "@pronexia/contracts";
import {
  formatExactPercentagePoints,
  formatFeasibilityBounds,
  formatFeasibilityStatus,
  formatPercentagePoints,
  formatRatioPercent,
  formatSatangToThb,
} from "../../lib/format";
import { formatInverseInterval, formatInverseStatus } from "../../lib/financial-presentation";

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

const TARGET_STATUS_LABELS: Record<"MET" | "NOT_MET" | "NOT_SELECTED", string> = {
  MET: "ถึงเป้า",
  NOT_MET: "ต่ำกว่าเป้า",
  NOT_SELECTED: "ไม่ระบุเป้า",
};

function formatAxisPoint(axis: SensitivityAxis, val: string | number) {
  if (axis === "SALES_QUANTITY") return `${Number(val).toLocaleString("th-TH")} ชิ้น`;
  return formatSatangToThb(String(val));
}

function formatCompactThb(valueThb: number) {
  const abs = Math.abs(valueThb);
  const sign = valueThb < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(abs >= 10_000 ? 0 : 1)}k`;
  return `${sign}${Math.round(abs).toLocaleString("th-TH")}`;
}

function absBigInt(v: bigint) {
  return v < 0n ? -v : v;
}

function safeBarPct(value: bigint, maxAbs: bigint) {
  if (maxAbs <= 0n) return 0;
  const pct = Number((absBigInt(value) * 1000n) / maxAbs) / 10;
  return Math.min(100, Math.max(0, pct));
}

function toneForAmount(satang: string | null): FinancialTone {
  if (satang === null) return "unknown";
  const value = BigInt(satang);
  return value > 0n ? "positive" : value < 0n ? "negative" : "neutral";
}

export function FinancialCompositionBar({
  result,
  testId = "financial-composition-bar",
}: {
  result: AnalysisResult["result"];
  testId?: string;
}) {
  const rev = BigInt(result.revenueSatang);
  const cogs = result.cogsSatang !== null ? BigInt(result.cogsSatang) : null;
  const gp = result.grossProfitSatang !== null ? BigInt(result.grossProfitSatang) : null;
  const marginTone = result.grossMargin === null ? "unknown" : toneForAmount(result.grossMargin.numerator);

  const maxAbs = [rev, cogs ?? 0n, gp ?? 0n].reduce((m, v) => (absBigInt(v) > m ? absBigInt(v) : m), 0n);
  const maxThb = Number(maxAbs) / 100;

  // Stacked breakdown bar (COGS + Positive GP = Revenue) when known & non-negative
  const canStack = rev > 0n && cogs !== null && gp !== null && gp >= 0n && cogs >= 0n;
  const cogsSharePct = canStack ? Math.min(100, Math.round(Number((cogs * 1000n) / rev) / 10)) : 0;
  const gpSharePct = canStack ? Math.max(0, 100 - cogsSharePct) : 0;

  const rows: Array<{
    key: string;
    label: string;
    badge: string;
    valueText: string;
    pct: number | null;
    gradient: string;
    textClass: string;
    dotClass: string;
  }> = [
    {
      key: "revenue",
      label: "รายได้ (Revenue)",
      badge: "REV",
      valueText: formatSatangToThb(result.revenueSatang),
      pct: safeBarPct(rev, maxAbs),
      gradient: "from-[var(--px-revenue)] to-[#38bdf8]",
      textClass: "text-[var(--px-revenue-text)]",
      dotClass: "bg-[var(--px-revenue)]",
    },
    {
      key: "cogs",
      label: "ต้นทุนขาย (COGS)",
      badge: "COST",
      valueText: result.cogsSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.cogsSatang),
      pct: cogs !== null ? safeBarPct(cogs, maxAbs) : null,
      gradient: "from-[var(--px-cost)] to-[#fbbf24]",
      textClass: result.cogsSatang === null ? "text-[var(--px-unknown-text)]" : "text-[var(--px-cost-text)]",
      dotClass: "bg-[var(--px-cost)]",
    },
    {
      key: "grossProfit",
      label: "กำไรขั้นต้น (Gross Profit)",
      badge: gp !== null && gp < 0n ? "LOSS" : "PROFIT",
      valueText: result.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.grossProfitSatang),
      pct: gp !== null ? safeBarPct(gp, maxAbs) : null,
      gradient: gp !== null && gp < 0n ? "from-[var(--px-negative)] to-[#fb7185]" : "from-[var(--px-profit)] to-[#4ade80]",
      textClass:
        gp === null
          ? "text-[var(--px-unknown-text)]"
          : gp < 0n
            ? "text-[var(--px-negative-text)]"
            : "text-[var(--px-profit-text)]",
      dotClass: gp !== null && gp < 0n ? "bg-[var(--px-negative)]" : "bg-[var(--px-profit)]",
    },
  ];

  return (
    <figure
      data-testid={testId}
      className="rounded-xl border border-[var(--px-border)] bg-[linear-gradient(180deg,var(--px-surface-raised)_0%,var(--px-surface)_100%)] p-4 sm:p-5"
    >
      <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-block size-2.5 rounded-full bg-[var(--px-revenue)] shadow-[0_0_8px_var(--px-revenue)]" />
          <span className="text-sm font-semibold text-[var(--px-ink)]">โครงสร้างรายได้ ต้นทุน และกำไรขั้นต้น</span>
        </div>
        <span
          data-testid="financial-margin-tone"
          data-tone={marginTone}
          className={`rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${FINANCIAL_TONE_BADGE[marginTone]}`}
        >
          มาร์จิน: {result.grossMargin ? formatRatioPercent(result.grossMargin) : "คำนวณไม่ได้"}
        </span>
      </figcaption>

      {canStack && (
        <div className="mb-4 rounded-lg border border-[var(--px-border)] bg-[var(--px-canvas)] p-3">
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-[var(--px-muted)]">
            <span>สัดส่วนต่อรายได้ 100%</span>
            <span className="font-mono tabular-nums">
              ต้นทุน {cogsSharePct}% · กำไรขั้นต้น {gpSharePct}%
            </span>
          </div>
          <div className="flex h-4 w-full overflow-hidden rounded-full bg-[var(--px-surface)]">
            <div
              className="px-anim-bar h-full bg-gradient-to-r from-[var(--px-cost)] to-[#fbbf24] transition-all"
              style={{ width: `${cogsSharePct}%` }}
              title={`ต้นทุนขาย ${cogsSharePct}%`}
            />
            <div
              className="px-anim-bar h-full bg-gradient-to-r from-[var(--px-profit)] to-[#4ade80] transition-all"
              style={{ width: `${gpSharePct}%` }}
              title={`กำไรขั้นต้น ${gpSharePct}%`}
            />
          </div>
        </div>
      )}

      <div
        role="img"
        aria-label={`โครงสร้างการเงิน: รายได้ ${formatSatangToThb(result.revenueSatang)}, ต้นทุนขาย ${result.cogsSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.cogsSatang)}, กำไรขั้นต้น ${result.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.grossProfitSatang)}`}
        className="space-y-3"
      >
        {rows.map((row) => (
          <div key={row.key} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2 font-medium text-[var(--px-text)]">
                <span className={`inline-block size-2 rounded-full ${row.dotClass}`} />
                {row.label}
              </span>
              <span className={`font-mono font-semibold tabular-nums ${row.textClass}`}>{row.valueText}</span>
            </div>
            <div className="relative h-5 overflow-hidden rounded-lg bg-[var(--px-canvas)]">
              {row.pct !== null ? (
                <div
                  className={`px-anim-bar h-full rounded-lg bg-gradient-to-r ${row.gradient} transition-all`}
                  style={{ width: `${Math.max(row.pct, row.pct > 0 ? 2 : 0)}%` }}
                />
              ) : (
                <div className="h-full w-full bg-[repeating-linear-gradient(45deg,transparent,transparent_6px,var(--px-border)_6px,var(--px-border)_10px)]" />
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex justify-between border-t border-[var(--px-border)] pt-2 font-mono text-[10px] tabular-nums text-[var(--px-muted)]">
        <span>0 THB</span>
        <span>{formatCompactThb(maxThb / 2)} THB</span>
        <span>{formatCompactThb(maxThb)} THB</span>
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
  if (availableUnits <= 0) return null;
  const fillPct = Math.min(100, Math.round((salesQuantity / availableUnits) * 100));
  const isShortage = remainingStock < 0;
  return (
    <figure
      data-testid={testId}
      className="rounded-xl border border-[var(--px-border)] bg-[linear-gradient(180deg,var(--px-surface-raised)_0%,var(--px-surface)_100%)] p-4"
    >
      <figcaption className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-[var(--px-ink)]">
        <span className="flex items-center gap-2">
          <span
            className={`inline-block size-2.5 rounded-full ${isShortage ? "bg-[var(--px-negative)]" : "bg-[var(--px-inventory)]"}`}
          />
          สมดุลสต็อก (จำนวนขายเทียบสต็อกที่มี)
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${
            isShortage
              ? "bg-[var(--px-negative-soft)] text-[var(--px-negative-text)]"
              : "bg-[var(--px-inventory)]/15 text-[var(--px-inventory-text)]"
          }`}
        >
          {isShortage
            ? `ขาดสต็อก ${Math.abs(remainingStock).toLocaleString("th-TH")} ชิ้น`
            : `คงเหลือ ${remainingStock.toLocaleString("th-TH")} ชิ้น (${100 - fillPct}%)`}
        </span>
      </figcaption>
      <div
        role="img"
        aria-label={`จำนวนขายที่สมมติ ${salesQuantity.toLocaleString("th-TH")} ชิ้น จากสต็อกที่มี ${availableUnits.toLocaleString("th-TH")} ชิ้น; สต็อกคงเหลือ ${remainingStock.toLocaleString("th-TH")} ชิ้น`}
        className="h-4 overflow-hidden rounded-full bg-[var(--px-canvas)]"
      >
        <div
          className={`h-full rounded-full transition-all ${
            isShortage
              ? "bg-gradient-to-r from-[var(--px-negative)] to-[#fb7185]"
              : "bg-gradient-to-r from-[var(--px-inventory)] to-[#c084fc]"
          }`}
          style={{ width: `${fillPct}%` }}
        />
      </div>
      <div className="mt-2 flex justify-between font-mono text-[11px] tabular-nums text-[var(--px-muted)]">
        <span>ขายสมมติ {salesQuantity.toLocaleString("th-TH")} ชิ้น ({fillPct}%)</span>
        <span>สต็อกที่มี {availableUnits.toLocaleString("th-TH")} ชิ้น</span>
      </div>
    </figure>
  );
}

export function ComparisonVarianceChart({
  result,
  testId = "comparison-variance-chart",
}: {
  result: ComparisonResult;
  testId?: string;
}) {
  const bRev = BigInt(result.baseline.revenueSatang);
  const sRev = BigInt(result.scenario.revenueSatang);
  const bGp = result.baseline.grossProfitSatang !== null ? BigInt(result.baseline.grossProfitSatang) : null;
  const sGp = result.scenario.grossProfitSatang !== null ? BigInt(result.scenario.grossProfitSatang) : null;
  const hasNegative = bRev < 0n || sRev < 0n || (bGp !== null && bGp < 0n) || (sGp !== null && sGp < 0n);
  const maxAbs = [bRev, sRev, bGp ?? 0n, sGp ?? 0n].reduce((m, v) => (absBigInt(v) > m ? absBigInt(v) : m), 1n);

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
    accentGradient: string;
  }> = [
    {
      key: "revenue",
      title: "รายได้ (Revenue)",
      baselineVal: bRev,
      scenarioVal: sRev,
      baselineText: formatSatangToThb(result.baseline.revenueSatang),
      scenarioText: formatSatangToThb(result.scenario.revenueSatang),
      deltaText: formatSatangToThb(result.delta.revenueSatang),
      deltaRelative: result.delta.revenueRelative ? formatRatioPercent(result.delta.revenueRelative) : null,
      deltaTone: BigInt(result.delta.revenueSatang) < 0n ? "negative" : "positive",
      accentGradient: "from-[var(--px-revenue)] to-[#38bdf8]",
    },
    {
      key: "grossProfit",
      title: "กำไรขั้นต้น (Gross Profit)",
      baselineVal: bGp,
      scenarioVal: sGp,
      baselineText: result.baseline.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.baseline.grossProfitSatang),
      scenarioText: result.scenario.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.scenario.grossProfitSatang),
      deltaText: result.delta.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.delta.grossProfitSatang),
      deltaRelative: result.delta.grossProfitRelative ? formatRatioPercent(result.delta.grossProfitRelative) : null,
      deltaTone: toneForAmount(result.delta.grossProfitSatang),
      accentGradient: "from-[var(--px-profit)] to-[#4ade80]",
    },
  ];

  function renderSignedTrack(val: bigint | null, gradient: string) {
    if (val === null) {
      return (
        <div className="h-3.5 flex-1 overflow-hidden rounded-md bg-[repeating-linear-gradient(45deg,transparent,transparent_6px,var(--px-border)_6px,var(--px-border)_10px)]" />
      );
    }
    const pct = safeBarPct(val, maxAbs);
    const neg = val < 0n;
    const fill = neg ? "from-[var(--px-negative)] to-[#fb7185]" : gradient;
    if (!hasNegative) {
      return (
        <div className="h-3.5 flex-1 overflow-hidden rounded-md bg-[var(--px-canvas)]">
          <div className={`h-full rounded-md bg-gradient-to-r ${fill}`} style={{ width: `${pct}%` }} />
        </div>
      );
    }
    // Diverging zero-center track when negative values exist
    const halfPct = pct / 2;
    return (
      <div className="relative h-3.5 flex-1 overflow-hidden rounded-md bg-[var(--px-canvas)]">
        <div className="absolute inset-y-0 left-1/2 w-px bg-[var(--px-border-strong)]" />
        <div
          className={`absolute inset-y-0 rounded-sm bg-gradient-to-r ${fill}`}
          style={
            neg
              ? { right: "50%", width: `${halfPct}%` }
              : { left: "50%", width: `${halfPct}%` }
          }
        />
      </div>
    );
  }

  return (
    <figure
      data-testid={testId}
      className="rounded-xl border border-[var(--px-border)] bg-[linear-gradient(180deg,var(--px-surface-raised)_0%,var(--px-surface)_100%)] p-4 sm:p-5"
    >
      <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-semibold text-[var(--px-ink)]">
          <span className="inline-block size-2.5 rounded-full bg-[var(--px-citron)]" />
          เปรียบเทียบฐานกับทางเลือก (Baseline vs Scenario)
        </span>
        {result.delta.grossMarginPercentagePoints && (
          <span
            className="rounded-full border border-[var(--px-border)] bg-[var(--px-canvas)] px-2.5 py-0.5 font-mono text-xs tabular-nums text-[var(--px-citron)]"
            title={formatExactPercentagePoints(result.delta.grossMarginPercentagePoints)}
          >
            Δ มาร์จิน: {formatPercentagePoints(result.delta.grossMarginPercentagePoints)}
          </span>
        )}
      </figcaption>
      <div
        role="img"
        aria-label={`เปรียบเทียบฐานกับทางเลือก: ผลต่างรายได้ ${formatSatangToThb(result.delta.revenueSatang)}, ผลต่างกำไรขั้นต้น ${result.delta.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.delta.grossProfitSatang)}`}
        className="space-y-4"
      >
        {groups.map((g) => (
          <div key={g.key} className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--px-ink)]">{g.title}</span>
              <span
                data-testid={`comparison-delta-${g.key}`}
                data-tone={g.deltaTone}
                className={`rounded-md border px-2 py-0.5 font-mono font-semibold tabular-nums ${FINANCIAL_TONE_BADGE[g.deltaTone]}`}
              >
                Δ {g.deltaText}
                {g.deltaRelative ? ` (${g.deltaRelative})` : ""}
              </span>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 text-[11px]">
                <span className="w-16 shrink-0 text-[var(--px-muted)]">ฐาน</span>
                {renderSignedTrack(g.baselineVal, "from-[#64748b] to-[#94a3b8]")}
                <span className="w-28 shrink-0 text-right font-mono tabular-nums text-[var(--px-muted)]">{g.baselineText}</span>
              </div>
              <div className="flex items-center gap-2.5 text-[11px]">
                <span className="w-16 shrink-0 font-medium text-[var(--px-ink)]">ทางเลือก</span>
                {renderSignedTrack(g.scenarioVal, g.accentGradient)}
                <span className="w-28 shrink-0 text-right font-mono font-semibold tabular-nums text-[var(--px-ink)]">{g.scenarioText}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--px-border)] pt-2 text-[10px] text-[var(--px-muted)]">
        <span className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1"><span className="inline-block size-2 rounded-sm bg-[#94a3b8]" /> ฐาน</span>
          <span className="inline-flex items-center gap-1"><span className="inline-block size-2 rounded-sm bg-[var(--px-revenue)]" /> รายได้ทางเลือก</span>
          <span className="inline-flex items-center gap-1"><span className="inline-block size-2 rounded-sm bg-[var(--px-profit)]" /> กำไรบวก</span>
          <span className="inline-flex items-center gap-1"><span className="inline-block size-2 rounded-sm bg-[var(--px-negative)]" /> ขาดทุน</span>
        </span>
        {hasNegative && <span className="font-mono">เส้นกลาง = 0 THB</span>}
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
  const statusLabel = formatFeasibilityStatus(result);
  const boundsLabel = formatFeasibilityBounds(result);
  const kind = result.bounds.kind;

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
  const formatExactQty = (v: bigint) => v.toLocaleString("th-TH");

  return (
    <figure
      data-testid={testId}
      className="rounded-xl border border-[var(--px-border)] bg-[linear-gradient(180deg,var(--px-surface-raised)_0%,var(--px-surface)_100%)] p-4 sm:p-5"
    >
      <figcaption className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-[var(--px-ink)]">
        <span className="flex items-center gap-2">
          <span className="inline-block size-2.5 rounded-full bg-[var(--px-profit)]" />
          ช่วงจำนวนขายที่เป็นไปได้ (Quantity Feasibility)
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
        aria-label={`สถานะเป้าหมาย ${statusLabel}; ช่วงจำนวนที่เป็นไปได้: ${boundsLabel}`}
        className="mt-2"
      >
        <svg viewBox="0 0 520 68" className="h-16 w-full">
          <line x1="32" y1="30" x2="488" y2="30" stroke="var(--px-border-strong)" strokeWidth="4" strokeLinecap="round" />
          <text x="32" y="54" fill="var(--px-muted)" fontSize="10" fontFamily="monospace">0 ชิ้น</text>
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
              <circle cx={xScale(minBig)} cy="30" r="5" fill="var(--px-citron)" stroke="var(--px-surface)" strokeWidth="1.5" />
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
              <circle cx={xScale(minBig)} cy="30" r="5" fill="var(--px-citron)" stroke="var(--px-surface)" strokeWidth="1.5" />
              <text x={xScale(minBig)} y="15" textAnchor="middle" fill="var(--px-citron)" fontSize="10" fontFamily="monospace">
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
            <span className="min-w-0 break-all">ขั้นต่ำ: {formatExactQty(minBig)} ชิ้น</span>
            <span className="min-w-0 break-all sm:text-right">ขั้นสูง: {formatExactQty(maxBig)} ชิ้น</span>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs tabular-nums text-[var(--px-muted)]">
          <span>รูปแบบช่วง: {kind}</span>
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
  const statusLabel = formatInverseStatus(result);
  const businessLabel = formatInverseInterval(result.businessPriceInterval);
  const supportedLabel = formatInverseInterval(result.supportedPriceInterval);
  const requiredLabel =
    result.minimumRequiredUnitPriceSatang === null
      ? "ยังระบุไม่ได้"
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
          ช่วงราคาตามเป้ากำไร (Business vs Supported Price Interval)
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
        aria-label={`ช่วงราคาตามกรอบธุรกิจ: ${businessLabel}; ช่วงราคาที่ระบบรองรับ: ${supportedLabel}; ราคาขั้นต่ำจากเป้ากำไร: ${requiredLabel}`}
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
              <line x1={reqX} y1="10" x2={reqX} y2="68" stroke="var(--px-citron)" strokeWidth="2" strokeDasharray="3 3" />
              <circle cx={reqX} cy="39" r="4.5" fill="var(--px-citron)" stroke="var(--px-surface)" strokeWidth="1.5" />
            </>
          )}

          <text x="28" y="77" fill="var(--px-muted)" fontSize="9.5" fontFamily="monospace">0 THB</text>
          <text x="492" y="77" textAnchor="end" fill="var(--px-muted)" fontSize="9.5" fontFamily="monospace">
            {formatCompactThb(Number(domainMax) / 100)} THB
          </text>
        </svg>

        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-[var(--px-border)] bg-[var(--px-canvas)] px-3 py-2">
            <span className="flex items-center gap-1.5 text-[11px] text-[var(--px-muted)]">
              <span className="inline-block size-2 rounded-full bg-[var(--px-revenue)]" />
              กรอบราคาธุรกิจ ({result.businessPriceInterval.kind})
            </span>
            <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[var(--px-ink)]">{businessLabel}</p>
          </div>
          <div className="rounded-lg border border-[var(--px-border)] bg-[var(--px-canvas)] px-3 py-2">
            <span className="flex items-center gap-1.5 text-[11px] text-[var(--px-muted)]">
              <span className="inline-block size-2 rounded-full bg-[var(--px-profit)]" />
              แถบช่วงราคาระบบ ({result.supportedPriceInterval.kind})
            </span>
            <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[var(--px-ink)]">{supportedLabel}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--px-citron)]/30 bg-[var(--px-surface)] px-3 py-2 font-mono text-[11px] tabular-nums">
          <span className="text-[var(--px-citron)]">● ราคาขั้นต่ำจากเป้ากำไร: {requiredLabel}</span>
          <span className="font-semibold text-[var(--px-profit-text)]">
            แนะนำขั้นต่ำ:{" "}
            {result.recommendedUnitPriceSatang === null ? "ไม่มีราคาที่ระบบแสดงได้" : formatSatangToThb(result.recommendedUnitPriceSatang)}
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
  const gradId = useId().replace(/:/g, "");
  const baselineIdx = Math.max(0, result.points.findIndex((p) => p.isBaseline));
  const [selectedIdx, setSelectedIdx] = useState(baselineIdx);
  const activeIdx = selectedIdx < result.points.length ? selectedIdx : baselineIdx;
  const activePoint = result.points[activeIdx];

  const numericGps = result.points.map((p) =>
    p.result.grossProfitSatang !== null ? Number(BigInt(p.result.grossProfitSatang)) / 100 : null,
  );
  const definedGps = numericGps.filter((v): v is number => v !== null);
  const targetNum =
    result.minimumGrossProfitSatang !== null ? Number(BigInt(result.minimumGrossProfitSatang)) / 100 : null;
  const minVal = Math.min(0, ...definedGps, ...(targetNum !== null ? [targetNum] : []));
  const maxVal = Math.max(0, ...definedGps, ...(targetNum !== null ? [targetNum] : []), minVal + 1);
  const span = maxVal - minVal || 1;

  const axisValues = result.points.map((p) => BigInt(String(p.axisValue)));
  const minAxis = axisValues.reduce((a, b) => (b < a ? b : a), axisValues[0] ?? 0n);
  const maxAxis = axisValues.reduce((a, b) => (b > a ? b : a), axisValues[0] ?? 0n);
  const axisSpan = maxAxis - minAxis;

  const width = 620;
  const height = 240;
  const padL = 68;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const yFor = (v: number) => padT + plotH - ((v - minVal) / span) * plotH;
  const xFor = (val: bigint) => {
    if (axisSpan === 0n) return padL + plotW / 2;
    const ratioBasisPoints = Number(((val - minAxis) * 10_000n) / axisSpan) / 10_000;
    return padL + ratioBasisPoints * plotW;
  };
  const zeroY = yFor(0);

  const yTicks = [minVal, minVal + span * 0.33, minVal + span * 0.66, maxVal];

  const coords = result.points.map((p, idx) => {
    const x = xFor(axisValues[idx] ?? 0n);
    const gp = numericGps[idx];
    const y = gp !== null ? yFor(gp) : null;
    return {
      x,
      y,
      isBaseline: p.isBaseline,
      status: p.targetStatus,
      gp,
      profitTone: toneForAmount(p.result.grossProfitSatang),
    };
  });

  const definedSegments: Array<Array<{ x: number; y: number }>> = [];
  let currentSegment: Array<{ x: number; y: number }> = [];
  for (const c of coords) {
    if (c.y === null) {
      if (currentSegment.length > 0) definedSegments.push(currentSegment);
      currentSegment = [];
      continue;
    }
    currentSegment.push({ x: c.x, y: c.y });
  }
  if (currentSegment.length > 0) definedSegments.push(currentSegment);

  const linePaths = definedSegments.map((segment) =>
    segment.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" "),
  );
  const areaPaths = definedSegments
    .filter((segment) => segment.length >= 2)
    .map((segment) =>
      `M ${segment[0]!.x.toFixed(1)} ${zeroY.toFixed(1)} ` +
      segment.map((point) => `L ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ") +
      ` L ${segment[segment.length - 1]!.x.toFixed(1)} ${zeroY.toFixed(1)} Z`,
    );

  const targetY = targetNum !== null && targetNum >= minVal && targetNum <= maxVal ? yFor(targetNum) : null;
  const activeGpTone = activePoint ? toneForAmount(activePoint.result.grossProfitSatang) : "unknown";

  return (
    <figure
      className="min-w-0 rounded-xl border border-[var(--px-border)] bg-[linear-gradient(180deg,var(--px-surface-raised)_0%,var(--px-surface)_100%)] p-4 sm:p-5"
      data-testid={testId}
      data-axis-scale="numeric"
      data-y-domain-min={minVal}
      data-y-domain-max={maxVal}
      data-unknown-point-count={coords.filter((point) => point.y === null).length}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <figcaption className="flex items-center gap-2 text-sm font-semibold text-[var(--px-ink)]">
            <span className="inline-block size-2.5 rounded-full bg-[var(--px-ink)]" />
            กราฟความอ่อนไหวของกำไรขั้นต้น ({AXIS_LABELS[result.axis]})
          </figcaption>
          <p className="mt-1 text-xs text-[var(--px-muted)]">
            แกนแนวนอนแสดงระยะตามค่าตัวเลขจริง (numeric scale) · แกนแนวตั้ง: กำไรขั้นต้น (THB)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--px-muted)]">
          <span className="inline-flex items-center gap-1"><span className="inline-block size-2.5 rounded-full bg-[var(--px-profit)]" /> กำไรบวก</span>
          <span className="inline-flex items-center gap-1"><span className="inline-block size-2.5 rounded-full bg-[var(--px-muted)]" /> กำไรศูนย์</span>
          <span className="inline-flex items-center gap-1"><span className="inline-block size-2.5 rounded-full bg-[var(--px-negative)]" /> ขาดทุน</span>
        </div>
      </div>

      <div
        className="mt-3 overflow-x-auto"
        tabIndex={0}
        role="img"
        aria-label={`กราฟความอ่อนไหว ${result.points.length} จุด ตามแกนตัวเลขจริง ${AXIS_LABELS[result.axis]}`}
      >
        <svg viewBox={`0 0 ${width} ${height}`} className="h-60 w-full min-w-[320px]">
          <defs>
            <linearGradient id={`sensArea-${gradId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--px-ink)" stopOpacity="0.10" />
              <stop offset="100%" stopColor="var(--px-ink)" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal Y-axis gridlines & ticks */}
          {yTicks.map((tick, i) => {
            const ty = yFor(tick);
            return (
              <g key={i}>
                <line x1={padL} y1={ty} x2={width - padR} y2={ty} stroke="var(--px-border)" strokeDasharray="2 3" />
                <text x={padL - 8} y={ty + 3.5} textAnchor="end" fill="var(--px-muted)" fontSize="10" fontFamily="monospace">
                  {formatCompactThb(tick)}
                </text>
              </g>
            );
          })}

          {/* Zero baseline */}
          <line x1={padL} y1={zeroY} x2={width - padR} y2={zeroY} stroke="var(--px-border-strong)" strokeWidth="1.5" strokeDasharray="4 4" />
          <text x={width - padR} y={zeroY - 5} textAnchor="end" fill="var(--px-muted)" fontSize="9.5" fontFamily="monospace">
            0 THB
          </text>

          {/* Target line */}
          {targetY !== null && targetNum !== null && (
            <>
              <line x1={padL} y1={targetY} x2={width - padR} y2={targetY} stroke="var(--px-citron)" strokeWidth="2" strokeDasharray="6 3" />
              <text x={padL + 6} y={targetY - 6} fill="var(--px-citron)" fontSize="10" fontWeight="600" fontFamily="monospace">
                เป้า {formatCompactThb(targetNum)} THB
              </text>
            </>
          )}

          {/* Area & Line */}
          {areaPaths.map((d, index) => <path key={`area-${index}`} data-testid="sensitivity-area-segment" d={d} fill={`url(#sensArea-${gradId})`} />)}
          {linePaths.map((d, index) => <path key={`line-${index}`} data-testid="sensitivity-profit-line" d={d} fill="none" stroke="var(--px-ink)" strokeWidth="2.5" strokeLinejoin="round" className="px-anim-line" />)}

          {/* Data points */}
          {coords.map((c, idx) =>
            c.y !== null ? (
              <circle
                key={idx}
                cx={c.x}
                cy={c.y}
                r={idx === activeIdx ? 7 : c.isBaseline ? 5.5 : 4}
                tabIndex={0}
                role="button"
                aria-label={`จุดที่ ${idx + 1}: ${formatAxisPoint(result.axis, result.points[idx]!.axisValue)} · กำไรขั้นต้น ${c.gp === null ? "ไม่ทราบ" : formatSatangToThb(result.points[idx]!.result.grossProfitSatang!)} · ${TARGET_STATUS_LABELS[c.status]}`}
                data-testid="sensitivity-profit-point"
                data-profit-sign={c.profitTone}
                data-target-status={c.status}
                onMouseEnter={() => setSelectedIdx(idx)}
                onFocus={() => setSelectedIdx(idx)}
                onClick={() => setSelectedIdx(idx)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedIdx(idx);
                  }
                }}
                fill={c.profitTone === "negative" ? "var(--px-negative)" : c.profitTone === "positive" ? "var(--px-profit)" : c.profitTone === "neutral" ? "var(--px-muted)" : "var(--px-unknown-text)"}
                stroke={c.isBaseline ? "var(--px-citron)" : idx === activeIdx ? "var(--px-ink)" : "var(--px-surface)"}
                strokeWidth={c.isBaseline ? 2.5 : idx === activeIdx ? 2.5 : 1.5}
                className="px-anim-dot cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
              />
            ) : null,
          )}

          {/* X-axis baseline & endpoints */}
          <line x1={padL} y1={height - padB} x2={width - padR} y2={height - padB} stroke="var(--px-border)" />
          <text x={padL} y={height - 10} fill="var(--px-muted)" fontSize="10" fontFamily="monospace">
            {formatAxisPoint(result.axis, result.points[0]?.axisValue ?? 0)}
          </text>
          <text x={width - padR} y={height - 10} textAnchor="end" fill="var(--px-muted)" fontSize="10" fontFamily="monospace">
            {formatAxisPoint(result.axis, result.points[result.points.length - 1]?.axisValue ?? 0)}
          </text>
        </svg>
      </div>

      {activePoint && (
        <div
          data-testid={inspectorTestId ?? `${testId}-inspector`}
          aria-live="polite"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--px-border)] bg-[var(--px-canvas)] px-3.5 py-2.5 text-xs"
        >
          <span className="font-semibold text-[var(--px-ink)]">
            {formatAxisPoint(result.axis, activePoint.axisValue)}
            {activePoint.isBaseline ? " (ฐาน)" : ""}
          </span>
          <span
            data-profit-sign={activeGpTone}
            className={`font-mono font-semibold tabular-nums ${FINANCIAL_TONE_TEXT[activeGpTone]}`}
          >
            กำไรขั้นต้น:{" "}
            {activePoint.result.grossProfitSatang !== null ? formatSatangToThb(activePoint.result.grossProfitSatang) : "ไม่ทราบ"}
          </span>
          <span className="font-mono tabular-nums text-[var(--px-muted)]">
            มาร์จิน: {activePoint.result.grossMargin !== null ? formatRatioPercent(activePoint.result.grossMargin) : "คำนวณไม่ได้"} ·{" "}
            {TARGET_STATUS_LABELS[activePoint.targetStatus]}
          </span>
        </div>
      )}
    </figure>
  );
}
