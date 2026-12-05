"use client";

import { useMemo } from "react";
import { EChartSurface, type PronexiaEChartsOption } from "../../../components/charts/EChartSurface";
import { HOME_STUDIO_REFERENCE } from "../model/home-studio-data";
import { HOME_FINANCIAL_COLORS } from "../../../components/material/financial-colors";

interface HomeStudioComparisonVisualProps {
  isTh: boolean;
  reducedMotion: boolean;
  compact?: boolean;
  className?: string;
}

function formatThb(amount: number): string {
  return `฿${Math.abs(amount).toLocaleString("en-US")}`;
}

function formatCompactThb(amount: number): string {
  if (amount === 0) return "฿0";
  return `฿${(amount / 1000).toLocaleString("en-US")}k`;
}

export function buildHomeStudioComparisonOption(
  isTh: boolean,
  reducedMotion: boolean,
  compact = false,
): PronexiaEChartsOption {
  const baselineProfit = HOME_STUDIO_REFERENCE.baseline.chart.grossProfit;
  const promotionProfit = HOME_STUDIO_REFERENCE.promotion.chart.grossProfit;
  return {
    animation: !reducedMotion,
    animationDurationUpdate: reducedMotion ? 0 : 420,
    animationEasingUpdate: "cubicOut",
    grid: {
      left: compact ? 72 : 86,
      right: compact ? 44 : 56,
      top: compact ? 12 : 18,
      bottom: compact ? 32 : 42,
      containLabel: true,
    },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
    xAxis: {
      type: "value",
      min: 0,
      max: 80_000,
      interval: 20_000,
      axisLine: { lineStyle: { color: "var(--px-border-strong)" } },
      axisLabel: {
        color: "var(--px-muted)",
        fontSize: compact ? 10 : 12,
        formatter: formatCompactThb,
      },
      splitLine: { lineStyle: { color: "var(--px-border)" } },
    },
    yAxis: {
      type: "category",
      data: [isTh ? "โปรโมชัน" : "Promotion", isTh ? "ฐานเดิม" : "Baseline"],
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: "var(--px-ink)", fontSize: compact ? 11 : 14, fontWeight: 600 },
    },
    series: [
      {
        id: "h03-comparison-gross-profit",
        name: isTh ? "กำไรขั้นต้น" : "Gross profit",
        type: "bar",
        barWidth: compact ? 30 : 46,
        data: [
          { value: promotionProfit, itemStyle: { color: HOME_FINANCIAL_COLORS.profit, borderRadius: [0, 8, 8, 0] } },
          { value: baselineProfit, itemStyle: { color: "var(--px-border-strong)", borderRadius: [0, 8, 8, 0] } },
        ],
        label: {
          show: true,
          position: "right",
          color: "var(--px-ink)",
          fontSize: compact ? 12 : 16,
          fontWeight: 700,
          formatter: (point: { value?: unknown }) => formatThb(Number(point.value ?? 0)),
        },
      },
    ],
  };
}

export function homeStudioComparisonAriaLabel(isTh: boolean): string {
  const { baseline, promotion, proof } = HOME_STUDIO_REFERENCE;
  return isTh
    ? `เปรียบเทียบกำไรขั้นต้น: ฐานเดิม ${formatThb(baseline.chart.grossProfit)}, โปรโมชัน ${formatThb(promotion.chart.grossProfit)}, ลดลง ${proof.map.delta.grossProfit}; รายได้ ${proof.map.baseline.revenue} เทียบ ${proof.map.promotion.revenue}; ต้นทุนขาย ${proof.map.baseline.cogs} เทียบ ${proof.map.promotion.cogs}`
    : `Gross profit comparison: baseline ${formatThb(baseline.chart.grossProfit)}, promotion ${formatThb(promotion.chart.grossProfit)}, change ${proof.map.delta.grossProfit}; revenue ${proof.map.baseline.revenue} vs ${proof.map.promotion.revenue}; COGS ${proof.map.baseline.cogs} vs ${proof.map.promotion.cogs}`;
}

export function HomeStudioComparisonVisual({
  isTh,
  reducedMotion,
  compact = false,
  className,
}: HomeStudioComparisonVisualProps) {
  const option = useMemo(
    () => buildHomeStudioComparisonOption(isTh, reducedMotion, compact),
    [compact, isTh, reducedMotion],
  );
  return (
    <EChartSurface
      option={option}
      ariaLabel={homeStudioComparisonAriaLabel(isTh)}
      reducedMotion={reducedMotion}
      className={className}
    />
  );
}
