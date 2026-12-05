"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { LazyEChartSurface } from "../../../components/charts/LazyEChartSurface";
import type { PronexiaEChartsOption } from "../../../components/charts/EChartSurface";
import { MaterialSurface } from "../../../components/material";
import { HOME_FINANCIAL_COLORS as SEMANTIC } from "../../../components/material/financial-colors";
import {
  HOME_LIVING_SCENARIOS,
  LIVING_FIXED_PARAMS,
  formatSignedThb,
  formatUnsignedThb,
} from "../model/home-living-scenarios";
import { useHomeHeroLocale } from "./home-hero-locale";
import { useHomeMotion } from "./home-motion-context";

const GLYPH_SHADOW = "0 1px 2px rgb(17 19 18 / 20%)";
const AUTO_DWELL_MS = 4000;
const SWIPE_THRESHOLD_PX = 40;

export function HomeIntelligenceGrid() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const dragDeltaXRef = useRef(0);

  const { locale } = useHomeHeroLocale();
  const { effectiveReduced } = useHomeMotion();

  const [activeIndex, setActiveIndex] = useState(0);
  const [manualPaused, setManualPaused] = useState(false);
  const [isOnscreen, setIsOnscreen] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  const isTh = locale === "th";
  const count = HOME_LIVING_SCENARIOS.length;
  const scenario = HOME_LIVING_SCENARIOS[activeIndex] ?? HOME_LIVING_SCENARIOS[0];
  // Root-cause fix: passive hover over a 1280px grid no longer freezes autoplay;
  // pause only on explicit pause, reduced motion, offscreen, or active dragging.
  const autoplayActive = !effectiveReduced && !manualPaused && isOnscreen && !isDragging;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsOnscreen(Boolean(entry?.isIntersecting)),
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!autoplayActive) return;
    const timer = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, AUTO_DWELL_MS);
    return () => window.clearTimeout(timer);
  }, [autoplayActive, activeIndex, count]);

  const goToIndex = useCallback(
    (nextIdx: number, pauseAuto = true) => {
      if (pauseAuto) setManualPaused(true);
      setActiveIndex(((nextIdx % count) + count) % count);
    },
    [count],
  );

  const handlePrev = useCallback(() => goToIndex(activeIndex - 1, true), [activeIndex, goToIndex]);
  const handleNext = useCallback(() => goToIndex(activeIndex + 1, true), [activeIndex, goToIndex]);

  const handleTogglePlayPause = () => setManualPaused((current) => !current);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button, a, input")) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
    dragDeltaXRef.current = 0;
    setIsDragging(true);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > Math.abs(dy)) dragDeltaXRef.current = dx;
  };

  const handlePointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    const dx = dragDeltaXRef.current;
    dragStartRef.current = null;
    dragDeltaXRef.current = 0;
    setIsDragging(false);
    if (dx <= -SWIPE_THRESHOLD_PX) goToIndex(activeIndex + 1, true);
    else if (dx >= SWIPE_THRESHOLD_PX) goToIndex(activeIndex - 1, true);
  };

  const isPausedDisplay = manualPaused;
  const gpColor =
    scenario.grossProfitStatus === "NEGATIVE"
      ? SEMANTIC.negative
      : scenario.grossProfitStatus === "ZERO"
        ? SEMANTIC.neutral
        : SEMANTIC.profit;
  const gpTextColor =
    scenario.grossProfitStatus === "NEGATIVE"
      ? "var(--mat-negative-text)"
      : scenario.grossProfitStatus === "ZERO"
        ? "var(--mat-neutral-text)"
        : "var(--mat-profit-text)";
  const deltaTextColor =
    scenario.profitDeltaStatus === "NEGATIVE"
      ? "var(--mat-negative-text)"
      : scenario.profitDeltaStatus === "ZERO"
        ? "var(--mat-neutral-text)"
        : "var(--mat-profit-text)";

  // Tile 01: Revenue ECharts (in-place update)
  const revenueChartOption = useMemo<PronexiaEChartsOption>(
    () => ({
      animation: !effectiveReduced,
      animationDurationUpdate: effectiveReduced ? 0 : 420,
      animationEasingUpdate: "cubicOut",
      grid: { left: 4, right: 4, top: 8, bottom: 20 },
      xAxis: {
        type: "value",
        min: 0,
        max: 300000,
        axisLine: { show: false },
        splitLine: { lineStyle: { color: "var(--px-border)" } },
        axisLabel: { color: "var(--px-muted)", fontSize: 10, formatter: (v: number) => `${v / 1000}k` },
      },
      yAxis: { type: "category", data: [""], show: false },
      series: [
        {
          id: "h02-rev-tile",
          type: "bar",
          barWidth: 18,
          showBackground: true,
          backgroundStyle: { color: "var(--px-surface-raised)", borderRadius: 9 },
          data: [{ value: scenario.revenueThb, itemStyle: { color: SEMANTIC.revenue, borderRadius: 9 } }],
        },
      ],
    }),
    [scenario.revenueThb, effectiveReduced],
  );

  // Tile 02: Cost / COGS ECharts (in-place update)
  const costChartOption = useMemo<PronexiaEChartsOption>(
    () => ({
      animation: !effectiveReduced,
      animationDurationUpdate: effectiveReduced ? 0 : 420,
      animationEasingUpdate: "cubicOut",
      grid: { left: 4, right: 4, top: 8, bottom: 20 },
      xAxis: {
        type: "value",
        min: 0,
        max: 300000,
        axisLine: { show: false },
        splitLine: { lineStyle: { color: "var(--px-border)" } },
        axisLabel: { color: "var(--px-muted)", fontSize: 10, formatter: (v: number) => `${v / 1000}k` },
      },
      yAxis: { type: "category", data: [""], show: false },
      series: [
        {
          id: "h02-cost-tile",
          type: "bar",
          barWidth: 18,
          showBackground: true,
          backgroundStyle: { color: "var(--px-surface-raised)", borderRadius: 9 },
          data: [{ value: scenario.cogsThb, itemStyle: { color: SEMANTIC.cost, borderRadius: 9 } }],
        },
      ],
    }),
    [scenario.cogsThb, effectiveReduced],
  );

  // Tile 03: Gross Profit Signed Linear Zero-Axis ECharts (Featured D: Clear Coated Glass)
  const profitChartOption = useMemo<PronexiaEChartsOption>(
    () => ({
      animation: !effectiveReduced,
      animationDurationUpdate: effectiveReduced ? 0 : 420,
      animationEasingUpdate: "cubicOut",
      grid: { left: 8, right: 8, top: 18, bottom: 20 },
      xAxis: {
        type: "value",
        min: -30000,
        max: 120000,
        axisLine: { show: true, lineStyle: { color: "var(--px-ink)" } },
        splitLine: { lineStyle: { color: "var(--px-border)" } },
        axisLabel: { color: "var(--px-muted)", fontSize: 10, formatter: (v: number) => (v === 0 ? "0" : `${v / 1000}k`) },
      },
      yAxis: { type: "category", data: [""], show: false },
      series: [
        {
          id: "h02-gp-tile",
          type: "bar",
          barWidth: 18,
          data: [{ value: scenario.grossProfitThb, itemStyle: { color: gpColor, borderRadius: 9 } }],
          markLine: {
            symbol: "none",
            silent: true,
            label: { formatter: isTh ? "เป้า 70k" : "70k", color: "var(--px-text)", fontSize: 10, fontWeight: 600 },
            lineStyle: { color: SEMANTIC.profit, type: "dashed", width: 1.5 },
            data: [{ xAxis: LIVING_FIXED_PARAMS.targetProfitThb }],
          },
        },
      ],
    }),
    [scenario.grossProfitThb, gpColor, effectiveReduced, isTh],
  );

  const feasLeftPct =
    scenario.feasibility.status === "FEASIBLE"
      ? (scenario.feasibility.minQuantity / LIVING_FIXED_PARAMS.availableStock) * 100
      : 0;
  const feasWidthPct =
    scenario.feasibility.status === "FEASIBLE"
      ? ((scenario.feasibility.maxQuantity - scenario.feasibility.minQuantity) /
          LIVING_FIXED_PARAMS.availableStock) *
        100
      : 0;
  const markerLeftPct = (scenario.salesQuantity / LIVING_FIXED_PARAMS.availableStock) * 100;
  const marginBarPct =
    scenario.grossMarginPct === null ? 0 : Math.min(100, Math.abs(scenario.grossMarginPct));
  const sensBarPct = Math.min(100, (scenario.sensitivityPer100Thb / 15000) * 100);

  return (
    <section
      ref={sectionRef}
      id="intelligence"
      aria-labelledby="h02-living-title"
      lang={locale}
      className="pxMaterialScope relative w-full border-b border-[var(--px-border)] bg-[var(--px-canvas)] py-10 text-[var(--px-ink)]"
    >
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-5 px-[clamp(16px,4vw,44px)]">
        {/* Compact Header + Merged Scenario Controls */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="inline-flex w-fit items-center rounded-full border border-[var(--px-border)] bg-[var(--px-surface-raised)] px-3 py-0.5 text-xs font-bold text-[var(--px-text)]">
              {isTh
                ? "Living Intelligence · 10 สถานการณ์สังเคราะห์"
                : "Living Intelligence · 10 Canonical Scenarios"}
            </span>
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h2
                id="h02-living-title"
                className="text-[clamp(1.45rem,2.4vw,2.05rem)] font-semibold leading-[1.18] tracking-[-0.02em] text-[var(--px-ink)]"
              >
                {scenario.indexLabel} {isTh ? scenario.titleTh : scenario.titleEn}
              </h2>
              <span className="text-xs font-medium tabular-nums text-[var(--px-muted)]">
                {formatUnsignedThb(scenario.unitPriceThb)} × {scenario.salesQuantity}{" "}
                {isTh ? "ชิ้น" : "units"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-h02-prev="true"
              aria-label={isTh ? "สถานการณ์ก่อนหน้า" : "Previous scenario"}
              onClick={handlePrev}
              className="grid size-9 place-items-center rounded-full border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] text-sm font-bold text-[var(--px-ink)] transition hover:bg-[var(--px-surface)]"
            >
              ‹
            </button>
            <button
              type="button"
              data-h02-next="true"
              aria-label={isTh ? "สถานการณ์ถัดไป" : "Next scenario"}
              onClick={handleNext}
              className="grid size-9 place-items-center rounded-full border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] text-sm font-bold text-[var(--px-ink)] transition hover:bg-[var(--px-surface)]"
            >
              ›
            </button>
            <button
              type="button"
              data-h02-pause="true"
              aria-label={isPausedDisplay
                ? (isTh ? "เล่นการเปลี่ยนสถานการณ์อัตโนมัติ" : "Resume automatic scenario changes")
                : (isTh ? "พักการเปลี่ยนสถานการณ์อัตโนมัติ" : "Pause automatic scenario changes")}
              aria-pressed={isPausedDisplay}
              onClick={handleTogglePlayPause}
              className="min-h-[36px] rounded-full border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] px-3.5 text-xs font-bold text-[var(--px-ink)] transition hover:bg-[var(--px-surface)]"
            >
              {isPausedDisplay ? (isTh ? "เล่น" : "Play") : isTh ? "พัก" : "Pause"}
            </button>
          </div>
        </div>

        {/* 3x2 OpenMarket-Inspired Analytical Feature Grid */}
        <div
          data-h02-carousel="true"
          data-h02-active={scenario.id}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") { e.preventDefault(); handleNext(); }
            else if (e.key === "ArrowLeft") { e.preventDefault(); handlePrev(); }
          }}
          style={{ touchAction: "pan-y" }}
          className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {/* Tile 01: Revenue (A: Satin Ceramic) */}
          <MaterialSurface variant="satin-ceramic" radius="md" className="flex flex-col justify-between gap-2 p-5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--px-muted)]">{isTh ? "01 รายได้รวม" : "01 Revenue"}</span>
              <span
                data-h02-kpi="revenue"
                className="text-xl font-bold tabular-nums"
                style={{ color: "var(--mat-revenue-text)" }}
              >
                {formatUnsignedThb(scenario.revenueThb)}
              </span>
            </div>
            <div className="h-[76px] w-full">
              <LazyEChartSurface option={revenueChartOption} className="h-full w-full" ariaLabel="Revenue chart" />
            </div>
          </MaterialSurface>

          {/* Tile 02: Cost / COGS (A: Satin Ceramic) */}
          <MaterialSurface variant="satin-ceramic" radius="md" className="flex flex-col justify-between gap-2 p-5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--px-muted)]">{isTh ? "02 ต้นทุนขาย" : "02 COGS"}</span>
              <span
                data-h02-kpi="cogs"
                className="text-xl font-bold tabular-nums"
                style={{ color: "var(--mat-cost-text)" }}
              >
                {formatUnsignedThb(scenario.cogsThb)}
              </span>
            </div>
            <div className="h-[76px] w-full">
              <LazyEChartSurface option={costChartOption} className="h-full w-full" ariaLabel="COGS chart" />
            </div>
          </MaterialSurface>

          {/* Tile 03: Gross Profit — Featured Tile (D: Clear Coated Glass) */}
          <MaterialSurface variant="clear-glass" radius="md" className="flex flex-col justify-between gap-2 p-5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--px-muted)]">{isTh ? "03 กำไรขั้นต้น" : "03 Gross profit"}</span>
              <span
                data-h02-kpi="gp"
                className="text-xl font-bold tabular-nums"
                style={{ color: gpTextColor }}
              >
                {formatSignedThb(scenario.grossProfitThb)}
              </span>
            </div>
            <div className="h-[76px] w-full">
              <LazyEChartSurface option={profitChartOption} className="h-full w-full" ariaLabel="Gross profit zero-axis chart" />
            </div>
          </MaterialSurface>

          {/* Tile 04: Gross Margin & Baseline Delta (E: Pearl Ceramic) */}
          <MaterialSurface variant="pearl-ceramic" radius="md" className="flex flex-col justify-between gap-3 p-5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--px-muted)]">{isTh ? "04 อัตรากำไร & ส่วนต่าง" : "04 Margin & Delta"}</span>
              <span
                data-h02-kpi="margin"
                className="text-xl font-bold tabular-nums"
                style={{
                  color:
                    scenario.grossMarginStatus === "UNKNOWN" || scenario.grossMarginStatus === "ZERO"
                      ? "var(--mat-neutral-text)"
                      : gpTextColor,
                }}
              >
                {scenario.grossMarginStatus === "UNKNOWN"
                  ? isTh ? "ไม่นิยาม" : "Undefined"
                  : scenario.grossMarginLabel}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              <div className="h-3 w-full overflow-hidden rounded-full bg-black/10" aria-hidden="true">
                <div
                  className="h-full rounded-full transition-all duration-300 motion-reduce:transition-none"
                  style={{
                    transition: effectiveReduced ? "none" : undefined,
                    width: `${marginBarPct.toFixed(1)}%`,
                    backgroundColor: scenario.grossMarginStatus === "NEGATIVE" ? SEMANTIC.negative : SEMANTIC.profit,
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-xs tabular-nums text-[var(--px-muted)]">
                <span>{isTh ? "ส่วนต่างจากกรณีฐาน" : "Delta vs baseline"}</span>
                <span className="font-bold" style={{ color: deltaTextColor }}>
                  {scenario.profitDeltaStatus === "ZERO" ? "฿0" : formatSignedThb(scenario.profitDeltaVsBaselineThb)}
                </span>
              </div>
            </div>
          </MaterialSurface>

          {/* Tile 05: Feasible Quantity Bounds (A: Satin Ceramic) */}
          <MaterialSurface variant="satin-ceramic" radius="md" className="flex flex-col justify-between gap-3 p-5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--px-muted)]">{isTh ? "05 ขอบเขตจำนวนขาย" : "05 Feasibility"}</span>
              <span
                data-h02-feas={scenario.feasibility.status}
                className="text-base font-bold tabular-nums"
                style={{
                  color: scenario.feasibility.status === "FEASIBLE" ? "var(--mat-profit-text)" : "var(--mat-negative-text)",
                }}
              >
                {scenario.feasibility.status === "FEASIBLE"
                  ? `${scenario.feasibility.label} ${isTh ? "ชิ้น" : "units"}`
                  : isTh ? "เป็นไปไม่ได้" : "Infeasible"}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              <div className="relative h-3 w-full rounded-full bg-black/10" aria-hidden="true">
                {scenario.feasibility.status === "FEASIBLE" && (
                  <div
                    className="absolute inset-y-0 rounded-full bg-[var(--px-inventory)] transition-all duration-300 motion-reduce:transition-none"
                    style={{ left: `${feasLeftPct.toFixed(2)}%`, width: `${feasWidthPct.toFixed(2)}%`, transition: effectiveReduced ? "none" : undefined }}
                  />
                )}
                <div
                  data-h02-marker="true"
                  className="absolute -inset-y-1 w-1 -translate-x-1/2 rounded-full bg-[var(--px-ink)] transition-all duration-300 motion-reduce:transition-none"
                  style={{ left: `${markerLeftPct.toFixed(2)}%`, transition: effectiveReduced ? "none" : undefined }}
                />
              </div>
              <div className="flex items-center justify-between text-xs tabular-nums text-[var(--px-muted)]">
                <span>0</span>
                <span className="font-semibold" style={{ color: "var(--mat-inventory-text)" }}>
                  {scenario.salesQuantity} {isTh ? "ชิ้น" : "units"}
                </span>
                <span>{LIVING_FIXED_PARAMS.availableStock}</span>
              </div>
            </div>
          </MaterialSurface>

          {/* Tile 06: Min Price & Price Sensitivity (A: Satin Ceramic) */}
          <MaterialSurface variant="satin-ceramic" radius="md" className="flex flex-col justify-between gap-3 p-5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--px-muted)]">{isTh ? "06 ราคาขั้นต่ำ & ความอ่อนไหว" : "06 Min Price & Sensitivity"}</span>
              <span
                data-h02-minprice="true"
                className="text-lg font-bold tabular-nums text-[var(--px-ink)]"
                style={{ textShadow: GLYPH_SHADOW }}
              >
                {scenario.requiredPrice.status === "FEASIBLE"
                  ? scenario.requiredPrice.label
                  : isTh ? "เป็นไปไม่ได้" : "Infeasible"}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              <div className="h-3 w-full overflow-hidden rounded-full bg-black/10" aria-hidden="true">
                <div
                  className="h-full rounded-full bg-[var(--px-revenue)] transition-all duration-300 motion-reduce:transition-none"
                  style={{ width: `${sensBarPct.toFixed(1)}%`, transition: effectiveReduced ? "none" : undefined }}
                />
              </div>
              <div className="flex items-center justify-between text-xs tabular-nums text-[var(--px-muted)]">
                <span>{isTh ? "ความอ่อนไหว / ฿100" : "Sensitivity / ฿100"}</span>
                <span className="font-bold text-[var(--px-ink)]">{scenario.sensitivityLabel}</span>
              </div>
            </div>
          </MaterialSurface>
        </div>

        {/* 10 Compact Pagination Dots */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label={isTh ? "เลือกสถานการณ์ 1 ถึง 10" : "Select scenario 1 to 10"}
            className="flex items-center gap-0.5"
          >
            {HOME_LIVING_SCENARIOS.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-h02-dot={item.id}
                  aria-pressed={selected}
                  aria-label={`${item.indexLabel} ${isTh ? item.titleTh : item.titleEn}`}
                  onClick={() => goToIndex(idx, true)}
                  className="grid size-7 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-[var(--mat-focus-ring)]"
                >
                  <span
                    aria-hidden="true"
                    style={{ transition: effectiveReduced ? "none" : undefined }}
                    className={
                      selected
                        ? "h-2 w-5 rounded-full bg-[var(--px-ink)] transition-all duration-300 motion-reduce:transition-none"
                        : "size-2 rounded-full bg-[var(--px-muted)] transition-all duration-300 motion-reduce:transition-none hover:bg-[var(--px-ink)]"
                    }
                  />
                </button>
              );
            })}
          </div>
          <span className="text-xs text-[var(--px-muted)]">
            {isTh
              ? "สลับอัตโนมัติทุก 4 วินาที · ข้อมูลสาธิตแบบสังเคราะห์ ไม่ใช่การพยากรณ์ยอดขาย"
              : "Auto-advances every 4s · Synthetic demonstration, not a sales forecast"}
          </span>
        </div>
      </div>
    </section>
  );
}
