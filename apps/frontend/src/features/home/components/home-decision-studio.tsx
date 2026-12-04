"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { LazyEChartSurface } from "../../../components/charts/LazyEChartSurface";
import type { PronexiaEChartsOption } from "../../../components/charts/EChartSurface";
import { MaterialSurface } from "../../../components/material";
import { Slider } from "../../../components/ui/slider";
import styles from "./home-decision-studio.module.css";
import { useHomeHeroLocale } from "./home-hero-locale";
import { useHomeMotion } from "./home-motion-context";
import { HOME_STUDIO_REFERENCE } from "../model/home-studio-data";
import { HomeFinancialValue } from "./home-financial-value";
import {
  buildHomeStudioComparisonOption,
  homeStudioComparisonAriaLabel,
} from "./home-studio-comparison-visual";

type StudioChapterKey =
  | "ANALYSIS"
  | "COMPARISON"
  | "FEASIBILITY"
  | "INVERSE_PRICING"
  | "SENSITIVITY";

const SEMANTIC = {
  revenue: "#1FB8F9",
  cost: "#F9851F",
  profit: "#22C55E",
  inventory: "#7127F1",
  negative: "#F42547",
  neutral: "#52525B",
  brand: "#2E5C47",
} as const;

interface StudioChapter {
  key: StudioChapterKey;
  index: string;
  titleEn: string;
  titleTh: string;
  descEn: string;
  descTh: string;
  stageTagEn: string;
  stageTagTh: string;
  footnoteEn: string;
  footnoteTh: string;
}

const CHAPTERS: readonly StudioChapter[] = [
  {
    key: "ANALYSIS",
    index: "01",
    titleEn: "Analyze",
    titleTh: "วิเคราะห์",
    descEn: "Decompose unit price, cost, and volume into exact gross profit before committing.",
    descTh: "แจกแจงราคาขาย ต้นทุน และจำนวนขายเป็นกำไรขั้นต้นที่แม่นยำก่อนตัดสินใจ",
    stageTagEn: "Profit structure · ฿2,000 × 100 units",
    stageTagTh: "โครงสร้างกำไร · ฿2,000 × 100 ชิ้น",
    footnoteEn: "Gross profit only (revenue minus COGS); excludes operating expenses.",
    footnoteTh: "แสดงเฉพาะกำไรขั้นต้น (รายได้หักต้นทุนขาย) ไม่ใช่กำไรสุทธิ",
  },
  {
    key: "COMPARISON",
    index: "02",
    titleEn: "Compare",
    titleTh: "เปรียบเทียบ",
    descEn: "See how a discount shifts revenue and gross profit side by side against your baseline.",
    descTh: "เห็นส่วนต่างรายได้และกำไรขั้นต้นของโปรโมชันเทียบกับฐานเดิมแบบเคียงข้าง",
    stageTagEn: "Baseline vs. Promotion · −10% price, +20% volume",
    stageTagTh: "ฐานเดิม เทียบ โปรโมชัน · ลดราคา 10% ยอดเพิ่ม 20%",
    footnoteEn: "Revenue rises +฿16,000 while COGS increases +฿26,000, reducing gross profit by −฿10,000.",
    footnoteTh: "รายได้เพิ่ม +฿16,000 แต่ต้นทุนขายเพิ่ม +฿26,000 ทำให้กำไรขั้นต้นลดลง −฿10,000",
  },
  {
    key: "FEASIBILITY",
    index: "03",
    titleEn: "Plan",
    titleTh: "วางเป้า",
    descEn: "Find the exact unit corridor for the promotion price and known stock limit.",
    descTh: "ดูช่วงจำนวนขายที่ถึงเป้ากำไร เมื่อใช้ราคาโปรโมชันและสต็อกที่ระบุ",
    stageTagEn: "Price ฿1,800 · Target ฿70,000 · Stock 150",
    stageTagTh: "ราคา ฿1,800 · เป้า ฿70,000 · สต็อก 150 ชิ้น",
    footnoteEn: "At ฿1,800 with ฿1,300 unit cost, fewer than 140 units misses the target; 150 is the stock limit.",
    footnoteTh: "เมื่อขาย ฿1,800 และต้นทุน ฿1,300 ต่ำกว่า 140 ชิ้นจะไม่ถึงเป้า โดย 150 ชิ้นคือขีดจำกัดสต็อก",
  },
  {
    key: "INVERSE_PRICING",
    index: "04",
    titleEn: "Price",
    titleTh: "ตั้งราคา",
    descEn: "Read the existing inverse-pricing result at the baseline quantity and cost.",
    descTh: "ดูผลหาราคาขั้นต่ำจากจำนวนขายและต้นทุนในกรณีฐาน",
    stageTagEn: "Inverse pricing floor · Cost ฿1,300 · 100 units",
    stageTagTh: "ราคาขั้นต่ำตามเป้า · ต้นทุน ฿1,300 · 100 ชิ้น",
    footnoteEn: "At fixed 100 units and ฿1,300 cost, pricing ≥฿2,000/unit achieves ฿70,000 gross profit.",
    footnoteTh: "เมื่อจำนวนขายคงที่ 100 ชิ้น ต้นทุน ฿1,300 ต้องตั้งราคา ≥฿2,000/ชิ้นจึงได้กำไร ฿70,000",
  },
  {
    key: "SENSITIVITY",
    index: "05",
    titleEn: "Explore",
    titleTh: "ทดสอบ",
    descEn: "Compare exact existing price cases at the same assumed sales quantity.",
    descTh: "เปรียบเทียบกรณีราคาที่มีอยู่ โดยกำหนดจำนวนขายเท่ากัน",
    stageTagEn: "Synthetic price cases · Fixed assumed quantity 100",
    stageTagTh: "กรณีราคาสังเคราะห์ · กำหนดจำนวนขาย 100 ชิ้น",
    footnoteEn: "These are separate deterministic cases, not a continuous demand curve or a sales forecast.",
    footnoteTh: "แต่ละจุดเป็นกรณีคำนวณแยกกัน ไม่ใช่เส้นอุปสงค์ต่อเนื่องหรือการพยากรณ์ยอดขาย",
  },
];

function formatThb(amount: number, signed = false): string {
  const formatted = Math.abs(amount).toLocaleString("en-US");
  if (amount < 0) return `−฿${formatted}`;
  if (signed && amount > 0) return `+฿${formatted}`;
  return `฿${formatted}`;
}

function formatCompactThb(amount: number): string {
  if (amount === 0) return "฿0";
  const sign = amount < 0 ? "−" : "";
  const thousands = Math.abs(amount) / 1000;
  return `${sign}฿${thousands.toLocaleString("en-US")}k`;
}

export function HomeDecisionStudio() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pendingJumpRef = useRef<{ targetY: number; frameId: number } | null>(null);
  const activeIndexRef = useRef(0);
  const { locale } = useHomeHeroLocale();
  const { effectiveReduced } = useHomeMotion();

  const [activeIndex, setActiveIndex] = useState(0);
  const [sensitivityCaseIndex, setSensitivityCaseIndex] = useState(2);

  const isTh = locale === "th";
  const count = CHAPTERS.length;
  const activeChapter = CHAPTERS[activeIndex] ?? CHAPTERS[0];
  const activeMode = activeChapter.key;

  // Native passive scroll-driven chapter progression on desktop (no wheel interception)
  useEffect(() => {
    let rafId = 0;

    const updateFromScroll = () => {
      rafId = 0;
      const track = trackRef.current;
      if (!track) return;
      if (window.innerWidth < 1024) return;

      const rect = track.getBoundingClientRect();
      const scrollable = track.offsetHeight - window.innerHeight;
      if (scrollable <= 1) return;

      const raw = -rect.top / scrollable;
      const clamped = Math.max(0, Math.min(1, raw));
      track.style.setProperty(
        "--h03-progress-width",
        `${Math.max(12, Math.round(clamped * 100))}%`,
      );

      const pendingJump = pendingJumpRef.current;
      if (pendingJump) {
        if (Math.abs(window.scrollY - pendingJump.targetY) <= 2) {
          pendingJumpRef.current = null;
        } else {
          return;
        }
      }

      const nextIdx = Math.min(count - 1, Math.floor(clamped * count));
      if (activeIndexRef.current !== nextIdx) {
        activeIndexRef.current = nextIdx;
        setActiveIndex(nextIdx);
      }
    };

    const onScroll = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateFromScroll);
    };
    const cancelPendingJump = () => {
      const pendingJump = pendingJumpRef.current;
      if (!pendingJump) return;
      if (pendingJump.frameId !== 0) window.cancelAnimationFrame(pendingJump.frameId);
      pendingJumpRef.current = null;
    };
    const onResize = () => {
      cancelPendingJump();
      onScroll();
    };
    const interruptJump = () => {
      cancelPendingJump();
    };
    const interruptJumpFromKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest("button, input, textarea, select, [role='slider'], [contenteditable='true']")) {
        return;
      }
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) {
        interruptJump();
      }
    };

    updateFromScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("wheel", interruptJump, { passive: true });
    window.addEventListener("touchstart", interruptJump, { passive: true });
    window.addEventListener("pointerdown", interruptJump, { passive: true });
    window.addEventListener("keydown", interruptJumpFromKey);
    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      cancelPendingJump();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("wheel", interruptJump);
      window.removeEventListener("touchstart", interruptJump);
      window.removeEventListener("pointerdown", interruptJump);
      window.removeEventListener("keydown", interruptJumpFromKey);
    };
  }, [count]);

  const jumpToChapter = useCallback(
    (idx: number) => {
      const clampedIdx = Math.max(0, Math.min(count - 1, idx));
      activeIndexRef.current = clampedIdx;
      setActiveIndex(clampedIdx);
      const previousJump = pendingJumpRef.current;
      if (previousJump?.frameId) window.cancelAnimationFrame(previousJump.frameId);
      pendingJumpRef.current = null;

      const track = trackRef.current;
      if (!track || window.innerWidth < 1024) return;

      const scrollable = track.offsetHeight - window.innerHeight;
      if (scrollable <= 1) return;

      const trackTop = track.getBoundingClientRect().top + window.scrollY;
      const targetProgress = (clampedIdx + 0.35) / count;
      const targetY = trackTop + Math.max(0, Math.min(1, targetProgress)) * scrollable;
      if (effectiveReduced) {
        window.scrollTo({ top: targetY, behavior: "instant" });
        return;
      }

      const jump = { targetY, frameId: 0 };
      const startY = window.scrollY;
      const startedAt = performance.now();
      const durationMs = 450;
      const animateJump = (now: number) => {
        if (pendingJumpRef.current !== jump) return;
        const progress = Math.min(1, (now - startedAt) / durationMs);
        const eased = 1 - (1 - progress) ** 3;
        window.scrollTo({
          left: window.scrollX,
          top: startY + (targetY - startY) * eased,
          behavior: "instant",
        });
        if (progress >= 1) {
          pendingJumpRef.current = null;
          return;
        }
        jump.frameId = window.requestAnimationFrame(animateJump);
      };
      pendingJumpRef.current = jump;
      jump.frameId = window.requestAnimationFrame(animateJump);
    },
    [count, effectiveReduced],
  );

  const sensitivityScenario =
    HOME_STUDIO_REFERENCE.fixedVolumePriceCases[sensitivityCaseIndex] ??
    HOME_STUDIO_REFERENCE.fixedVolumePriceCases[0]!;

  // Keep one chart surface and use only the verified Home reference values.
  const chartOption = useMemo<PronexiaEChartsOption>(() => {
    const baseAnim = {
      animation: !effectiveReduced,
      animationDurationUpdate: effectiveReduced ? 0 : 420,
      animationEasingUpdate: "cubicOut" as const,
    };

    if (activeMode === "ANALYSIS") {
      const { revenue, cogs, grossProfit } = HOME_STUDIO_REFERENCE.baseline.chart;
      return {
        ...baseAnim,
        grid: { left: 54, right: 30, top: 26, bottom: 38, containLabel: true },
        tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
        xAxis: {
          type: "value",
          min: 0,
          max: revenue,
          interval: 50_000,
          axisLine: { lineStyle: { color: "#c9cfca" } },
          axisLabel: { color: "#3b403d", fontSize: 12, formatter: formatCompactThb },
          splitLine: { lineStyle: { color: "#dfe3df" } },
        },
        yAxis: {
          type: "category",
          data: [isTh ? "รายได้รวม" : "Revenue"],
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: "#111312", fontSize: 14, fontWeight: 600 },
        },
        series: [
          {
            id: "h03-analysis-cogs",
            name: isTh ? "ต้นทุนขาย" : "COGS",
            type: "bar",
            stack: "revenue",
            barWidth: 88,
            data: [cogs],
            itemStyle: { color: SEMANTIC.cost },
            label: { show: true, position: "inside", color: "#111312", fontSize: 14, fontWeight: 700, formatter: () => `${isTh ? "ต้นทุน" : "COGS"} ${formatThb(cogs)} · 65%` },
          },
          {
            id: "h03-analysis-gross-profit",
            name: isTh ? "กำไรขั้นต้น" : "Gross profit",
            type: "bar",
            stack: "revenue",
            barWidth: 88,
            data: [grossProfit],
            itemStyle: { color: SEMANTIC.profit },
            label: { show: true, position: "inside", color: "#111312", fontSize: 14, fontWeight: 700, formatter: () => `${isTh ? "กำไรขั้นต้น" : "Gross profit"} ${formatThb(grossProfit)} · 35%` },
          },
        ],
      };
    }

    if (activeMode === "COMPARISON") {
      return buildHomeStudioComparisonOption(isTh, effectiveReduced);
    }

    if (activeMode === "FEASIBILITY") {
      const { minQuantity, maxQuantity } = HOME_STUDIO_REFERENCE.feasibility;
      return {
        ...baseAnim,
        grid: { left: 38, right: 58, top: 40, bottom: 48, containLabel: true },
        tooltip: { trigger: "none" },
        xAxis: {
          type: "value",
          min: 0,
          max: maxQuantity,
          interval: 50,
          name: isTh ? "จำนวนขาย (ชิ้น)" : "Sales quantity (units)",
          nameLocation: "middle",
          nameGap: 26,
          axisLine: { lineStyle: { color: "#aeb8b1", width: 1.5 } },
          axisLabel: { color: "#111312", fontSize: 13, fontWeight: 600, formatter: (value: number) => `${value}` },
        },
        yAxis: {
          type: "category",
          data: [isTh ? "จำนวนขาย" : "Sales quantity"],
          show: false,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { show: false },
        },
        series: [
          {
            id: "h03-infeasible-quantity-range",
            type: "bar",
            stack: "h03-feasibility-range",
            barWidth: 36,
            data: [minQuantity],
            itemStyle: { color: "#e1e4e1", borderRadius: [5, 0, 0, 5] },
            markLine: {
              silent: true,
              symbol: "none",
              label: { show: false },
              data: [
                { xAxis: minQuantity, name: isTh ? "ถึงเป้ากำไร ฿70,000" : "฿70,000 target" },
                { xAxis: maxQuantity, name: isTh ? "สต็อกสูงสุด" : "Stock limit", lineStyle: { color: "#111312", type: "dashed" } },
              ],
              lineStyle: { color: SEMANTIC.brand, width: 2.5 },
            },
          },
          {
            id: "h03-feasible-quantity-range",
            type: "bar",
            stack: "h03-feasibility-range",
            barWidth: 36,
            data: [maxQuantity - minQuantity],
            itemStyle: { color: SEMANTIC.brand, borderRadius: [0, 5, 5, 0] },
            emphasis: { disabled: true },
          },
        ],
      };
    }

    if (activeMode === "INVERSE_PRICING") {
      const { minPriceThb, unitCostThb } = HOME_STUDIO_REFERENCE.inversePricing;
      const requiredUnitProfit = minPriceThb - unitCostThb;
      const priceDomain = { min: 0, max: 2500 };
      return {
        ...baseAnim,
        grid: { left: 72, right: 46, top: 42, bottom: 48, containLabel: true },
        tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
        xAxis: {
          type: "value",
          ...priceDomain,
          interval: 500,
          name: isTh ? "ราคาขายต่อชิ้น (บาท)" : "Unit price (THB)",
          nameLocation: "middle",
          nameGap: 28,
          axisLine: { lineStyle: { color: "#aeb8b1", width: 1.5 } },
          axisLabel: { color: "#111312", fontSize: 12, formatter: (value: number) => formatThb(value) },
        },
        yAxis: {
          type: "category",
          data: [isTh ? "ราคาขั้นต่ำในกรณีฐาน" : "Baseline minimum price"],
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: "#111312", fontSize: 13, fontWeight: 600 },
        },
        series: [
          {
            id: "h03-price-bridge-cost",
            name: isTh ? "ต้นทุนต่อชิ้น" : "Unit cost",
            type: "bar",
            stack: "minimum-price",
            barWidth: 84,
            data: [unitCostThb],
            itemStyle: { color: SEMANTIC.cost },
            label: { show: true, position: "inside", color: "#111312", fontSize: 14, fontWeight: 700, formatter: () => `${isTh ? "ต้นทุน" : "Cost"} ${formatThb(unitCostThb)}` },
            markLine: {
              silent: true,
              symbol: "none",
              lineStyle: { color: SEMANTIC.brand, type: "solid", width: 2.5 },
              label: { show: false },
              data: [{ xAxis: minPriceThb }],
            },
          },
          {
            id: "h03-price-bridge-profit",
            name: isTh ? "กำไรต่อชิ้นที่ต้องเพิ่ม" : "Gross profit per unit",
            type: "bar",
            stack: "minimum-price",
            barWidth: 84,
            data: [requiredUnitProfit],
            itemStyle: { color: SEMANTIC.profit },
            label: { show: true, position: "inside", color: "#111312", fontSize: 14, fontWeight: 700, formatter: () => `${isTh ? "กำไร/ชิ้น" : "Profit/unit"} ${formatThb(requiredUnitProfit)}` },
          },
        ],
      };
    }

    const sensitivityCases = HOME_STUDIO_REFERENCE.fixedVolumePriceCases;
    return {
      ...baseAnim,
      grid: { left: 52, right: 40, top: 30, bottom: 48, containLabel: true },
      tooltip: { trigger: "item" },
      xAxis: {
        type: "category",
        data: sensitivityCases.map((scenario) => `฿${scenario.unitPriceThb.toLocaleString("en-US")}`),
        axisLine: { lineStyle: { color: "#aeb8b1", width: 1.5 } },
        axisTick: { show: false },
        axisLabel: { color: "#111312", fontSize: 12, fontWeight: 600 },
        name: isTh ? "ราคาขายต่อชิ้น" : "Unit price",
        nameLocation: "middle",
        nameGap: 28,
      },
      yAxis: {
        type: "value",
        min: -20_000,
        max: 80_000,
        interval: 20_000,
        splitLine: { lineStyle: { color: "#dfe3df" } },
        axisLabel: { color: "#3b403d", fontSize: 12, formatter: formatCompactThb },
      },
      series: [
        {
          id: "h03-sensitivity-cases",
          name: isTh ? "กำไรขั้นต้น" : "Gross profit",
          type: "bar",
          barWidth: 48,
          data: sensitivityCases.map((scenario, index) => ({
            name: isTh ? scenario.titleTh : scenario.titleEn,
            value: scenario.grossProfitThb,
            itemStyle: {
              color: scenario.grossProfitStatus === "NEGATIVE"
                ? SEMANTIC.negative
                : scenario.grossProfitStatus === "ZERO"
                  ? SEMANTIC.neutral
                  : SEMANTIC.brand,
              borderColor: index === sensitivityCaseIndex ? "#111312" : "#ffffff",
              borderWidth: index === sensitivityCaseIndex ? 2.5 : 1,
              borderRadius: [6, 6, 0, 0],
            },
          })),
          label: {
            show: true,
            position: "top",
            color: "#111312",
            fontSize: 13,
            fontWeight: 700,
            formatter: (point: { value?: unknown }) => formatThb(Number(point.value ?? 0), true),
          },
          markLine: {
            silent: true,
            symbol: "none",
            lineStyle: { color: "#66736b", type: "solid", width: 1.5 },
            label: { show: false },
            data: [{ yAxis: 0 }],
          },
        },
      ],
    };
  }, [activeMode, effectiveReduced, isTh, sensitivityCaseIndex]);

  const chartAriaLabel = useMemo(() => {
    const { baseline, feasibility, inversePricing, fixedVolumePriceCases } = HOME_STUDIO_REFERENCE;
    if (activeMode === "ANALYSIS") {
      return isTh
        ? `แผนภูมิแจกแจงรายได้กรณีฐาน: รายได้ ${formatThb(baseline.chart.revenue)}, ต้นทุนขาย ${formatThb(baseline.chart.cogs)} หรือ 65%, กำไรขั้นต้น ${formatThb(baseline.chart.grossProfit)} หรืออัตรากำไร 35%`
        : `Baseline revenue composition: revenue ${formatThb(baseline.chart.revenue)}, COGS ${formatThb(baseline.chart.cogs)} or 65%, gross profit ${formatThb(baseline.chart.grossProfit)} or 35% margin`;
    }
    if (activeMode === "COMPARISON") {
      return homeStudioComparisonAriaLabel(isTh);
    }
    if (activeMode === "FEASIBILITY") {
      return isTh
        ? `ช่วงจำนวนขายที่เป็นไปได้ตั้งแต่ 0 ถึง ${feasibility.maxQuantity} ชิ้น; ถึงเป้ากำไรขั้นต้น ฿70,000 ที่ ${feasibility.minQuantity} ชิ้น และสต็อกสูงสุด ${feasibility.maxQuantity} ชิ้น`
        : `Feasibility quantity axis from 0 to ${feasibility.maxQuantity} units; ฿70,000 gross profit target is met at ${feasibility.minQuantity}; stock is capped at ${feasibility.maxQuantity} units`;
    }
    if (activeMode === "INVERSE_PRICING") {
      return isTh
        ? `กรณีฐาน 100 ชิ้น ต้นทุนต่อชิ้น ${formatThb(inversePricing.unitCostThb)}, กำไรขั้นต้นเป้าหมาย ฿70,000 หรือ ฿700 ต่อชิ้น, ราคาขั้นต่ำ ${formatThb(inversePricing.minPriceThb)}`
        : `Baseline at 100 units: unit cost ${formatThb(inversePricing.unitCostThb)}, gross profit target ฿70,000 or ฿700 per unit, minimum price ${formatThb(inversePricing.minPriceThb)}`;
    }
    const cases = fixedVolumePriceCases
      .map((scenario) => `${formatThb(scenario.unitPriceThb)}: ${formatThb(scenario.grossProfitThb, true)}`)
      .join(isTh ? ", " : "; ");
    return isTh
      ? `กรณีราคาสังเคราะห์แยกจากกันที่จำนวนขายคงที่ 100 ชิ้น: ${cases}; ไม่ใช่เส้นอุปสงค์หรือการพยากรณ์`
      : `Separate synthetic price cases at a fixed assumed quantity of 100 units: ${cases}; not a continuous demand curve or forecast`;
  }, [activeMode, isTh]);

  return (
    <section
      id="studio"
      lang={locale}
      data-testid="home-decision-studio"
      data-active-mode={activeMode}
      data-active-chapter={activeChapter.index}
      aria-label={isTh ? "Decision Studio แบบเล่าเรื่องตามการเลื่อนหน้าจอ" : "Scroll-driven Decision Studio"}
      className={`${styles.studioRoot} pxMaterialScope relative w-full border-b border-black/10 bg-[#f4f3ef] text-[#111312]`}
    >
      <div className="mx-auto w-full max-w-[1280px] px-[clamp(16px,4vw,44px)] py-12 lg:py-16">
        {/* Tuned 220vh native scroll track for 5 crisp chapters with natural entry/exit */}
        <div
          ref={trackRef}
          data-testid="h03-scroll-track"
          className="relative lg:min-h-[220vh]"
        >
          <div className={styles.stickyFrame} data-testid="h03-sticky-frame">
            <div className="grid w-full grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-8">
              {/* LEFT COLUMN: White-first editorial chapter typography */}
              <div className="min-w-0 lg:col-span-4">
                <div className="mb-6 flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#52525b]">
                    {isTh ? "Decision Studio · 5 ความสามารถ" : "Decision Studio · 5 Capabilities"}
                  </p>
                  <span className="font-mono text-xs font-medium text-[#52525b]">
                    {activeChapter.index} / 05
                  </span>
                </div>

                {/* Mobile / Tablet compact chapter pills (< lg) */}
                <div
                  role="group"
                  aria-label={isTh ? "เลือกบทความสามารถ" : "Select capability chapter"}
                  className="mb-5 flex flex-wrap gap-1.5 lg:hidden"
                >
                  {CHAPTERS.map((chapter, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={chapter.key}
                        type="button"
                        aria-pressed={isActive}
                        data-h03-chapter-trigger="true"
                        onClick={() => jumpToChapter(idx)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                          isActive
                            ? "bg-[#111312] text-white"
                            : "bg-black/[0.06] text-[#52525b] hover:bg-black/10"
                        }`}
                      >
                        {isTh ? chapter.titleTh : chapter.titleEn}
                      </button>
                    );
                  })}
                </div>

                {/* Desktop editorial stacked chapter titles */}
                <nav
                  aria-label={isTh ? "บทเล่าเรื่อง Decision Studio" : "Decision Studio chapters"}
                  className="hidden space-y-2 lg:block"
                >
                  {CHAPTERS.map((chapter, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <div
                        key={chapter.key}
                        className={`border-l-[3px] pl-5 transition-all ${
                          effectiveReduced ? "duration-0" : "duration-300"
                        } ${isActive ? "border-[#111312] py-2.5" : "border-black/10 py-1"}`}
                      >
                        <button
                          type="button"
                          data-testid={`h03-chapter-${chapter.key}`}
                          data-h03-chapter-trigger="true"
                          aria-current={isActive ? "step" : undefined}
                          onClick={() => jumpToChapter(idx)}
                          className="group flex w-full items-baseline gap-3.5 rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111312] focus-visible:ring-offset-2"
                        >
                          <span
                            className={`font-mono text-xs transition-colors ${
                              isActive
                                ? "font-semibold text-[#111312]"
                                : "font-medium text-[#71717a] group-hover:text-[#3f3f46]"
                            }`}
                          >
                            {chapter.index}
                          </span>
                          <span
                            className={`${styles.chapterHeading} text-pretty transition-all ${
                              effectiveReduced ? "duration-0" : "duration-300"
                            } ${
                              isActive
                                ? "font-semibold text-[#111312]"
                                : "font-medium text-[#71717a] group-hover:text-[#3f3f46]"
                            }`}
                          >
                            {isTh ? chapter.titleTh : chapter.titleEn}
                          </span>
                        </button>

                        {/* Contextual description revealed only for the active chapter */}
                        <div
                          aria-hidden={!isActive}
                          className={`overflow-hidden transition-all ${
                            effectiveReduced ? "duration-0" : "duration-300"
                          } ${isActive ? "mt-2.5 max-h-24 opacity-100" : "max-h-0 opacity-0"}`}
                        >
                          <p className="pl-8 text-[15px] leading-[1.75] text-[#3f3f46]">
                            {isTh ? chapter.descTh : chapter.descEn}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </nav>

                {/* Mobile / Tablet active editorial title + description */}
                <div className="lg:hidden">
                  <h2 className="text-3xl font-semibold leading-[1.22] tracking-tight text-[#111312]">
                    {isTh ? activeChapter.titleTh : activeChapter.titleEn}
                  </h2>
                  <p className="mt-2 text-sm leading-[1.75] text-[#3f3f46]">
                    {isTh ? activeChapter.descTh : activeChapter.descEn}
                  </p>
                </div>

                {/* Scroll progress indicator + real Decision Lab CTA */}
                <div className="mt-7 flex items-center justify-between gap-4 border-t border-black/10 pt-4">
                  <div className="hidden h-1 w-32 overflow-hidden rounded-full bg-black/10 lg:block">
                    <div
                      className="h-full rounded-full bg-[#111312] transition-all duration-150"
                      style={{ width: "var(--h03-progress-width, 12%)" }}
                    />
                  </div>
                  <Link
                    href="/decision-lab"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111312] transition-colors hover:text-[#52525b]"
                  >
                    {isTh ? "เปิด Decision Lab จริง →" : "Open real Decision Lab →"}
                  </Link>
                </div>
              </div>

              {/* RIGHT COLUMN: Single unified MaterialSurface stage (no nested dashboard cards) */}
              <div className="min-w-0 lg:col-span-8">
                <MaterialSurface
                  variant="clear-glass"
                  radius="lg"
                  className={`${styles.stage} min-w-0 w-full`}
                  data-testid="h03-story-stage"
                  role="group"
                  aria-label={isTh ? activeChapter.titleTh : activeChapter.titleEn}
                >
                  {/* Stage header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.08] pb-4">
                    <span className="text-xs font-semibold text-[#3f3f46]">
                      {isTh ? activeChapter.stageTagTh : activeChapter.stageTagEn}
                    </span>
                    <span className="rounded-full border border-black/10 bg-white/80 px-2.5 py-0.5 text-[11px] font-medium text-[#52525b]">
                      {isTh ? "ตัวอย่างจำลอง (ไม่ยิง API)" : "Synthetic preview"}
                    </span>
                  </div>

                  {/* CHAPTER-SPECIFIC EDITORIAL FOCAL POINT (Flat, clean, zero nested cards) */}
                  <div
                    key={activeMode}
                    className="mt-6"
                    data-testid={`h03-composition-${activeMode}`}
                    style={{ animation: effectiveReduced ? "none" : "home-story-arrive 320ms ease-out both" }}
                  >
                    {activeMode === "ANALYSIS" && (
                      <div className="flex flex-wrap items-baseline justify-between gap-4 pb-2">
                        <div>
                          <span className="block text-xs font-medium text-[#52525b]">
                            {isTh ? "รายได้รวม" : "Revenue"}
                          </span>
                          <HomeFinancialValue color={SEMANTIC.revenue} className="text-3xl tracking-tight">
                            {HOME_STUDIO_REFERENCE.proof.map.baseline.revenue}
                          </HomeFinancialValue>
                        </div>
                        <span className="text-2xl font-light text-black/25">−</span>
                        <div>
                          <span className="block text-xs font-medium text-[#52525b]">
                            {isTh ? "ต้นทุนขาย" : "COGS"}
                          </span>
                          <HomeFinancialValue color={SEMANTIC.cost} className="text-3xl tracking-tight">
                            {HOME_STUDIO_REFERENCE.proof.map.baseline.cogs}
                          </HomeFinancialValue>
                        </div>
                        <span className="text-2xl font-light text-black/25">=</span>
                        <div>
                          <span className="block text-xs font-medium text-[#52525b]">
                            {isTh
                              ? `กำไรขั้นต้น (${HOME_STUDIO_REFERENCE.proof.map.baseline.grossMargin})`
                              : `Gross profit (${HOME_STUDIO_REFERENCE.proof.map.baseline.grossMargin})`}
                          </span>
                          <HomeFinancialValue color={SEMANTIC.profit} className="text-3xl tracking-tight">
                            {HOME_STUDIO_REFERENCE.proof.map.baseline.grossProfit}
                          </HomeFinancialValue>
                        </div>
                      </div>
                    )}

                    {activeMode === "COMPARISON" && (
                      <div className="grid grid-cols-1 gap-3 pb-2 sm:grid-cols-2 sm:divide-x sm:divide-black/10" data-testid="h03-comparison-context">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717a]">
                            {isTh ? "ฐานเดิม (Baseline)" : "Baseline"}
                          </p>
                          <p className="mt-1 text-sm text-[#52525b]">
                            {isTh
                              ? `${HOME_STUDIO_REFERENCE.baseline.scenario.unitPriceThb.toLocaleString("th-TH")} × ${HOME_STUDIO_REFERENCE.baseline.scenario.salesQuantity} ชิ้น`
                              : `฿${HOME_STUDIO_REFERENCE.baseline.scenario.unitPriceThb.toLocaleString("en-US")} × ${HOME_STUDIO_REFERENCE.baseline.scenario.salesQuantity} units`}
                          </p>
                          <p className="mt-1.5 text-sm leading-[1.65] text-[#3f403d]">
                            {isTh ? "รายได้" : "Revenue"} {HOME_STUDIO_REFERENCE.proof.map.baseline.revenue} · {isTh ? "ต้นทุนขาย" : "COGS"} {HOME_STUDIO_REFERENCE.proof.map.baseline.cogs}
                          </p>
                          <p className="mt-1 text-lg font-semibold tabular-nums text-[#111312]">
                            {isTh ? "กำไรขั้นต้น" : "Gross profit"} {HOME_STUDIO_REFERENCE.proof.map.baseline.grossProfit} · {HOME_STUDIO_REFERENCE.proof.map.baseline.grossMargin}
                          </p>
                        </div>
                        <div className="sm:pl-6">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52525b]">
                            {isTh ? "โปรโมชัน" : "Promotion"}
                          </p>
                          <p className="mt-1 text-sm text-[#52525b]">
                            {isTh
                              ? `${HOME_STUDIO_REFERENCE.promotion.scenario.unitPriceThb.toLocaleString("th-TH")} × ${HOME_STUDIO_REFERENCE.promotion.scenario.salesQuantity} ชิ้น`
                              : `฿${HOME_STUDIO_REFERENCE.promotion.scenario.unitPriceThb.toLocaleString("en-US")} × ${HOME_STUDIO_REFERENCE.promotion.scenario.salesQuantity} units`}
                          </p>
                          <p className="mt-1.5 text-sm leading-[1.65] text-[#3f403d]">
                            {isTh ? "รายได้" : "Revenue"} {HOME_STUDIO_REFERENCE.proof.map.promotion.revenue} · {isTh ? "ต้นทุนขาย" : "COGS"} {HOME_STUDIO_REFERENCE.proof.map.promotion.cogs}
                          </p>
                          <p className="mt-1 text-lg font-semibold tabular-nums text-[#111312]">
                            {isTh ? "กำไรขั้นต้น" : "Gross profit"} {HOME_STUDIO_REFERENCE.proof.map.promotion.grossProfit} · {HOME_STUDIO_REFERENCE.proof.map.promotion.grossMargin}
                          </p>
                        </div>
                        <p className="sm:col-span-2 border-t border-black/10 pt-2 text-sm font-semibold tabular-nums text-[#2E5C47]" data-testid="h03-comparison-delta">
                          {isTh ? "กำไรขั้นต้นเปลี่ยนแปลง" : "Gross profit change"} {HOME_STUDIO_REFERENCE.proof.map.delta.grossProfit}
                        </p>
                      </div>
                    )}

                    {activeMode === "FEASIBILITY" && (
                      <div className="pb-2">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xs font-medium text-[#52525b]">
                            {isTh ? "ช่วงจำนวนขายที่ทำได้จริง" : "Feasible unit corridor"}
                          </span>
                          <HomeFinancialValue color={SEMANTIC.inventory} className="text-2xl">
                            {isTh
                              ? `${HOME_STUDIO_REFERENCE.feasibility.minQuantity} – ${HOME_STUDIO_REFERENCE.feasibility.maxQuantity} ชิ้น`
                              : `${HOME_STUDIO_REFERENCE.feasibility.minQuantity} – ${HOME_STUDIO_REFERENCE.feasibility.maxQuantity} units`}
                          </HomeFinancialValue>
                        </div>
                        <p className="mt-2 text-xs leading-[1.7] text-[#52525b]">
                          {isTh
                            ? "ช่วงสีเขียวคือจำนวนขายที่ถึงเป้า โดยแกนแนวนอนใช้สเกลจำนวนชิ้นจริงตั้งแต่ 0 ถึงสต็อกสูงสุด"
                            : "The green interval marks quantities that meet the target on a true 0-to-stock unit scale."}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs font-medium text-[#3f403d]">
                          <span className="inline-flex items-center gap-1.5">
                            <span aria-hidden="true" className="h-3 w-0.5 bg-[#2E5C47]" />
                            {isTh ? `${HOME_STUDIO_REFERENCE.feasibility.minQuantity} ชิ้น · ถึงเป้ากำไร` : `${HOME_STUDIO_REFERENCE.feasibility.minQuantity} units · target met`}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span aria-hidden="true" className="h-3 border-l border-dashed border-[#111312]" />
                            {isTh ? `${HOME_STUDIO_REFERENCE.feasibility.maxQuantity} ชิ้น · ขีดจำกัดสต็อก` : `${HOME_STUDIO_REFERENCE.feasibility.maxQuantity} units · stock limit`}
                          </span>
                        </div>
                      </div>
                    )}

                    {activeMode === "INVERSE_PRICING" && (
                      <div className="flex flex-wrap items-center justify-between gap-4 pb-2">
                        <div>
                          <span className="block text-xs text-[#52525b]">
                            {isTh ? "ต้นทุนต่อชิ้น" : "Unit cost floor"}
                          </span>
                          <HomeFinancialValue color={SEMANTIC.cost} className="text-2xl">
                            {formatThb(HOME_STUDIO_REFERENCE.inversePricing.unitCostThb)}
                          </HomeFinancialValue>
                        </div>
                        <div className="flex-1 px-2">
                          <div className="h-2 w-full rounded-full bg-gradient-to-r from-[#F9851F] via-[#eab308] to-[#22C55E]" />
                          <p className="mt-1.5 text-center text-xs font-medium text-[#52525b]">
                            {isTh ? "ต้นทุนที่ใช้ในกรณีฐาน" : "Baseline unit cost"}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="block text-xs text-[#52525b]">
                            {isTh ? "ราคาขั้นต่ำ" : "Min feasible price"}
                          </span>
                          <HomeFinancialValue color={SEMANTIC.profit} className="text-2xl">
                            ≥ {formatThb(HOME_STUDIO_REFERENCE.inversePricing.minPriceThb)}
                          </HomeFinancialValue>
                        </div>
                      </div>
                    )}

                    {activeMode === "SENSITIVITY" && (
                      <div className="flex flex-wrap items-center justify-between gap-4 pb-2">
                        <div className="flex flex-wrap items-baseline gap-6">
                          <div>
                            <span className="block text-xs text-[#52525b]">
                              {isTh ? "ราคาทดสอบ" : "Test price"}
                            </span>
                            <span className="text-2xl font-bold tabular-nums text-[#111312]">
                              ฿{sensitivityScenario.unitPriceThb.toLocaleString("en-US")}
                            </span>
                          </div>
                          <div>
                            <span className="block text-xs text-[#52525b]">
                              {isTh ? "รายได้" : "Revenue"}
                            </span>
                            <HomeFinancialValue color={SEMANTIC.revenue} className="text-2xl">
                              {formatThb(sensitivityScenario.revenueThb)}
                            </HomeFinancialValue>
                          </div>
                          <div>
                            <span className="block text-xs text-[#52525b]">
                              {isTh ? "กำไรขั้นต้น" : "Gross profit"}
                            </span>
                            <HomeFinancialValue
                              className="text-2xl"
                              color={sensitivityScenario.grossProfitStatus === "NEGATIVE"
                                  ? SEMANTIC.negative
                                  : sensitivityScenario.grossProfitStatus === "ZERO"
                                    ? SEMANTIC.neutral
                                    : SEMANTIC.profit}
                            >
                              {formatThb(sensitivityScenario.grossProfitThb, true)}
                            </HomeFinancialValue>
                          </div>
                        </div>
                        <div className="w-full sm:w-48">
                          <Slider
                            aria-label={isTh ? "เลือกกรณีราคาสังเคราะห์" : "Select synthetic price case"}
                            min={0}
                            max={HOME_STUDIO_REFERENCE.fixedVolumePriceCases.length - 1}
                            step={1}
                            value={[sensitivityCaseIndex]}
                            onValueChange={(vals) => {
                              if (typeof vals[0] === "number") setSensitivityCaseIndex(vals[0]);
                            }}
                          />
                        </div>
                        <p className="w-full text-xs leading-[1.7] text-[#52525b]" data-testid="h03-sensitivity-case">
                          {isTh
                            ? `กรณี ${sensitivityScenario.titleTh} · กำหนดจำนวนขาย ${sensitivityScenario.salesQuantity} ชิ้น · ไม่ใช่การคาดการณ์อุปสงค์`
                            : `${sensitivityScenario.titleEn} case · assumed quantity ${sensitivityScenario.salesQuantity} units · no demand forecast`}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* PERSISTENT MOUNTED CHART (Directly integrated, no nested card) */}
                  <div className={styles.chartFrame} data-testid="h03-chart-frame">
                    <LazyEChartSurface
                      option={chartOption}
                      className={styles.chart}
                      ariaLabel={chartAriaLabel}
                      reducedMotion={effectiveReduced}
                    />
                  </div>

                  {/* Stage footnote */}
                  <p className="mt-3 text-xs leading-relaxed text-[#52525b]">
                    {isTh ? activeChapter.footnoteTh : activeChapter.footnoteEn}
                  </p>
                </MaterialSurface>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
