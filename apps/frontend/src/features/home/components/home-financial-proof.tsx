"use client";

import { useMemo, useState } from "react";
import { LazyEChartSurface } from "../../../components/charts/LazyEChartSurface";
import type { PronexiaEChartsOption } from "../../../components/charts/EChartSurface";
import { formatRatioPercent } from "../../../lib/format";
import { HOME_DEMO_SNAPSHOT } from "../model/home-demo";
import { HOME_STUDIO_REFERENCE } from "../model/home-studio-data";
import type { HomeProofView } from "../model/home-presentation";
import { useHomeHeroLocale } from "./home-hero-locale";
import { useHomeMotion } from "./home-motion-context";

interface HomeFinancialProofProps {
  proof: HomeProofView;
}

function formatThb(amount: number): string {
  const sign = amount < 0 ? "−" : "";
  return `${sign}฿${Math.abs(amount).toLocaleString("en-US")}`;
}

function signedRatioPercent(ratio: { numerator: string; denominator: string }, positive = false): string {
  const formatted = formatRatioPercent(ratio).replaceAll("-", "−").replace(/\s*\([^)]*\)$/, "");
  return positive && BigInt(ratio.numerator) > 0n ? `+${formatted}` : formatted;
}

const proofRowLabels = {
  th: ["ราคาขายต่อชิ้น", "ต้นทุนต่อชิ้น", "จำนวนขาย (สมมติ)", "รายรับ", "ต้นทุนขาย", "กำไรขั้นต้น", "อัตรากำไรขั้นต้น"],
  en: ["Unit price", "Unit cost", "Assumed quantity", "Revenue", "COGS", "Gross profit", "Gross margin"],
} as const;

export function HomeFinancialProof({ proof }: HomeFinancialProofProps) {
  const [step, setStep] = useState(4);
  const [activeStory, setActiveStory] = useState<0 | 1 | 2>(0);
  const { locale } = useHomeHeroLocale();
  const { effectiveReduced } = useHomeMotion();
  const isTh = locale === "th";
  const visibleStep = step;
  const activeStoryTitle = activeStory === 0
    ? (isTh ? "รายได้กับกำไร" : "Revenue and profit")
    : activeStory === 1
      ? (isTh ? "จำนวนขายกับกำไร" : "Volume and profit")
      : (isTh ? "ขอบเขตที่ทำได้" : "Feasible boundary");

  const baselineProfit = HOME_STUDIO_REFERENCE.baseline.chart.grossProfit;
  const promotionProfit = HOME_STUDIO_REFERENCE.promotion.chart.grossProfit;
  const revenueDelta = Number(BigInt(HOME_DEMO_SNAPSHOT.delta.revenueSatang) / 100n);
  const costDelta = Number(BigInt(HOME_DEMO_SNAPSHOT.delta.cogsSatang) / 100n);
  const higherPrice = HOME_STUDIO_REFERENCE.higherPrice;
  const higherProfitDelta = higherPrice.profitDeltaVsBaselineThb;
  const feasible = HOME_STUDIO_REFERENCE.feasibility;

  const bridgeOption = useMemo<PronexiaEChartsOption>(() => ({
    animation: !effectiveReduced,
    animationDurationUpdate: effectiveReduced ? 0 : 420,
    animationEasingUpdate: "cubicOut",
    grid: { left: 48, right: 20, top: 28, bottom: 38, containLabel: true },
    xAxis: {
      type: "category",
      data: isTh ? ["ฐาน", "รายได้ที่เพิ่ม", "ต้นทุนที่เพิ่ม", "โปรโมชัน"] : ["Baseline", "Revenue change", "COGS change", "Promotion"],
      axisLine: { lineStyle: { color: "var(--px-border-strong)" } },
      axisTick: { show: false },
      axisLabel: { color: "var(--px-muted)", fontSize: 11, interval: 0 },
    },
    yAxis: {
      type: "value",
      min: 0,
      max: 100000,
      interval: 25000,
      splitLine: { lineStyle: { color: "var(--px-border)", type: "dashed" } },
      axisLabel: { color: "var(--px-muted)", fontSize: 11, formatter: (value: number) => `${Math.round(value / 1000)}k` },
    },
    series: [
      {
        type: "bar",
        stack: "home-proof-bridge",
        silent: true,
        itemStyle: { color: "transparent" },
        data: [0, baselineProfit, promotionProfit, 0],
      },
      {
        type: "bar",
        stack: "home-proof-bridge",
        barWidth: "46%",
        label: {
          show: true,
          position: "top",
          color: "var(--px-ink)",
          fontSize: 11,
          formatter: (params: { dataIndex?: number; value?: unknown }) => {
            const index = params.dataIndex ?? 0;
            const values = [baselineProfit, revenueDelta, costDelta, promotionProfit];
            const shown = index === 1 ? visibleStep >= 2 : index === 2 ? visibleStep >= 3 : index === 3 ? visibleStep >= 4 : true;
            if (!shown) return "";
            if (index === 1) return `+${formatThb(values[index] ?? 0)}`;
            if (index === 2) return `−${formatThb(values[index] ?? 0)}`;
            return formatThb(values[index] ?? 0);
          },
        },
        data: [
          { value: baselineProfit, itemStyle: { color: "var(--px-profit)" } },
          { value: visibleStep >= 2 ? revenueDelta : 0, itemStyle: { color: "var(--px-revenue)" } },
          { value: visibleStep >= 3 ? costDelta : 0, itemStyle: { color: "var(--px-cost)" } },
          { value: visibleStep >= 4 ? promotionProfit : 0, itemStyle: { color: "var(--px-profit)" } },
        ],
      },
    ],
  }), [baselineProfit, costDelta, effectiveReduced, isTh, promotionProfit, revenueDelta, visibleStep]);

  const volumeOption = useMemo<PronexiaEChartsOption>(() => ({
    animation: !effectiveReduced,
    animationDurationUpdate: effectiveReduced ? 0 : 420,
    animationEasingUpdate: "cubicOut",
    grid: { left: 20, right: 86, top: 20, bottom: 28, containLabel: true },
    xAxis: {
      type: "value",
      min: 0,
      max: 80000,
      interval: 20000,
      splitLine: { lineStyle: { color: "var(--px-border)", type: "dashed" } },
      axisLabel: { color: "var(--px-muted)", fontSize: 11, formatter: (value: number) => `${value / 1000}k` },
    },
    yAxis: {
      type: "category",
      data: isTh ? ["ฐาน · ฿2,000 × 100 ชิ้น", "ราคาสูงขึ้น · ฿2,200 × 80 ชิ้น"] : ["Baseline · ฿2,000 × 100", "Higher price · ฿2,200 × 80"],
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: "var(--px-text)", fontSize: 11, width: 160, overflow: "truncate" },
    },
    series: [{
      type: "bar",
      barWidth: 26,
      data: [
        { value: HOME_STUDIO_REFERENCE.baseline.scenario.grossProfitThb, itemStyle: { color: "var(--px-profit)", borderRadius: [0, 5, 5, 0] } },
        { value: higherPrice.grossProfitThb, itemStyle: { color: "var(--px-profit)", borderRadius: [0, 5, 5, 0] } },
      ],
      label: {
        show: true,
        position: "right",
        color: "var(--px-ink)",
        fontWeight: 600,
        formatter: (params: { value?: unknown }) => formatThb(Number(params.value ?? 0)),
      },
    }],
  }), [effectiveReduced, higherPrice.grossProfitThb, isTh]);

  const feasibilityOption = useMemo<PronexiaEChartsOption>(() => ({
    animation: !effectiveReduced,
    grid: { left: 20, right: 24, top: 34, bottom: 42, containLabel: true },
    tooltip: { trigger: "none" },
    xAxis: {
      type: "value",
      min: 0,
      max: feasible.maxQuantity,
      interval: 25,
      name: isTh ? "จำนวนขาย (ชิ้น)" : "Sales quantity (units)",
      nameLocation: "middle",
      nameGap: 28,
      axisLine: { lineStyle: { color: "var(--px-border-strong)" } },
      axisLabel: { color: "var(--px-muted)", fontSize: 11 },
    },
    yAxis: { type: "value", min: 0, max: 1, show: false, splitLine: { show: false } },
    series: [{
      type: "line",
      data: [[0, 0.5], [feasible.maxQuantity, 0.5]],
      symbol: "none",
      lineStyle: { color: "transparent", width: 0 },
      markArea: {
        silent: true,
        data: [
          [{ xAxis: 0, itemStyle: { color: "var(--px-negative-surface)" } }, { xAxis: feasible.minQuantity }],
          [{ xAxis: feasible.minQuantity, itemStyle: { color: "var(--px-profit-surface)" } }, { xAxis: feasible.maxQuantity }],
        ],
      },
      markLine: {
        silent: true,
        symbol: "none",
        label: { show: false },
        lineStyle: { color: "var(--px-profit)", width: 2 },
        data: [{ xAxis: feasible.minQuantity }],
      },
    }],
  }), [effectiveReduced, feasible.maxQuantity, feasible.minQuantity, isTh]);

  const profitChange = HOME_DEMO_SNAPSHOT.delta.grossProfitRelative;
  const revenueChangeRatio = HOME_DEMO_SNAPSHOT.delta.revenueRelative;
  const thbDeltaFormat = (value: number) => `${value > 0 ? "+" : value < 0 ? "−" : ""}฿${Math.abs(value).toLocaleString("en-US")}`;

  return (
    <section id="proof" aria-labelledby="proof-title" className="border-b border-[var(--px-border)] bg-[var(--px-surface)] text-[var(--px-ink)]">
      <div className="mx-auto max-w-[1360px] px-[clamp(16px,5vw,76px)] pt-[clamp(48px,7vw,86px)]">
        <p className="font-mono text-[11px] uppercase tracking-[0.13em] text-[var(--px-active-text)]">04 / {isTh ? "หลักฐานสามมุม" : "Three evidence stories"}</p>
        <h2 id="proof-title" className="mt-3 max-w-3xl text-[clamp(2rem,3.6vw,3.8rem)] font-semibold leading-[1.2] tracking-[-0.035em] text-[var(--px-ink)]">
          {isTh ? "ตัวเลขช่วยให้เห็นทางเลือกชัดขึ้น" : "See the tradeoffs before choosing"}
        </h2>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--px-text)] sm:text-base">
          {isTh
            ? "ทุกกรณีเป็นข้อมูลสังเคราะห์ตามเงื่อนไขที่ระบุ จำนวนขายเป็นสมมติฐาน ไม่ใช่ผลตอบสนองต่อราคา"
            : "These are synthetic, deterministic cases. Sales quantities are assumptions, not a response forecast to price."}
        </p>

        <div className="mt-7 flex flex-wrap gap-2" role="group" aria-label={isTh ? "เลือกเรื่องตัวอย่าง" : "Choose an evidence story"}>
          {([
            { index: 0, th: "รายได้กับกำไร", en: "Revenue and profit" },
            { index: 1, th: "จำนวนขายกับกำไร", en: "Volume and profit" },
            { index: 2, th: "ขอบเขตที่ทำได้", en: "Feasible boundary" },
          ] as const).map((story) => (
            <button
              key={story.index}
              type="button"
              aria-pressed={activeStory === story.index}
              aria-controls="h04-active-story"
              onClick={() => setActiveStory(story.index)}
              className={`min-h-11 rounded-full border px-4 py-2 text-sm font-medium transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)] ${activeStory === story.index ? "border-[var(--px-active-border)] bg-[var(--px-active-surface)] text-[var(--px-active-text)]" : "border-[var(--px-control-border)] bg-transparent text-[var(--px-text)] hover:bg-[var(--px-surface-raised)]"}`}
            >
              <span className="mr-2 font-mono text-[11px]">0{story.index + 1}</span>
              {isTh ? story.th : story.en}
            </button>
          ))}
        </div>
        <p className="sr-only" role="status" aria-live="polite">
          {isTh ? `เลือกเรื่อง ${activeStoryTitle}` : `Selected story: ${activeStoryTitle}`}
        </p>

        <div data-testid="h04-stage" data-active-story={activeStory} className="mt-3 border-t border-[var(--px-border)]">
        {activeStory === 0 && <article id="h04-active-story" data-testid="h04-story-revenue-profit" aria-labelledby="h04-revenue-title" className="grid gap-8 py-[clamp(34px,5vw,62px)] min-[920px]:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] min-[920px]:items-center min-[920px]:gap-12">
          <div className="min-w-0">
            <p className="font-mono text-xs text-[var(--px-active-text)]">01 / {isTh ? "รายได้กับกำไร" : "Revenue and profit"}</p>
            <h3 id="h04-revenue-title" className="mt-3 max-w-xl text-2xl font-semibold leading-[1.25] tracking-tight text-[var(--px-ink)] sm:text-3xl">
              {isTh ? "รายได้เพิ่ม แต่กำไรขั้นต้นลด" : "Revenue can rise while gross profit falls"}
            </h3>
            <p className="mt-3 max-w-xl text-sm leading-7 text-[var(--px-text)]">
              {isTh
                ? "กรณีโปรโมชันใช้ราคาที่ต่ำลงและจำนวนขายที่สมมติไว้สูงขึ้น โดยไม่อ้างว่าราคาทำให้ยอดขายเพิ่ม"
                : "The promotion case pairs a lower price with an assumed higher quantity; it does not claim price caused the volume."}
            </p>
            <div className="mt-6 flex flex-wrap gap-x-8 gap-y-4">
              <div>
                <strong className="block text-3xl font-semibold tabular-nums text-[var(--px-revenue-text)]">{signedRatioPercent(revenueChangeRatio, true)}</strong>
                <span className="text-xs text-[var(--px-text)]">{isTh ? "รายได้เทียบกับฐาน" : "Revenue vs. baseline"}</span>
              </div>
              <div>
                <strong className="block text-3xl font-semibold tabular-nums text-[var(--px-negative-text)]">{signedRatioPercent(profitChange)}</strong>
                <span className="text-xs text-[var(--px-text)]">{isTh ? "กำไรขั้นต้นเทียบกับฐาน" : "Gross profit vs. baseline"}</span>
              </div>
            </div>
            <p className="mt-3 text-xs leading-6 text-[var(--px-muted)]">
              {isTh ? "กำไรขั้นต้นเปลี่ยน " : "Gross profit changes by "}
              {proof.map.delta.grossProfit} · {isTh ? "ดูอัตราส่วนที่แน่นอนได้ในรายละเอียดด้านล่าง" : "exact ratios are available in the details below."}
            </p>
            <details className="mt-5 border-t border-[var(--px-border)] pt-4 text-sm">
              <summary className="min-h-11 cursor-pointer py-2 font-medium text-[var(--px-ink)] underline decoration-[var(--px-brand-green)]/50 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
                {isTh ? "ดูสมมติฐานและตัวเลขทั้งหมด" : "Show assumptions and exact values"}
              </summary>
              <div
                role="region"
                tabIndex={0}
                aria-label={isTh ? "ตารางสมมติฐานและผลลัพธ์ทางการเงิน เลื่อนแนวนอนได้" : "Financial assumptions and results table; scroll horizontally"}
                className="mt-3 min-w-0 max-w-full overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]"
              >
                <table className="w-full min-w-[520px] border-collapse text-left text-xs tabular-nums text-[var(--px-text)]">
                  <thead><tr className="border-b border-[var(--px-border)] text-[var(--px-ink)]">
                    <th scope="col" className="py-2 pr-3 font-medium">{isTh ? "รายการ" : "Measure"}</th>
                    <th scope="col" className="px-3 py-2 font-medium">{isTh ? "ฐาน" : "Baseline"}</th>
                    <th scope="col" className="px-3 py-2 font-medium">{isTh ? "โปรโมชัน" : "Promotion"}</th>
                    <th scope="col" className="py-2 pl-3 font-medium">{isTh ? "ผลต่าง" : "Change"}</th>
                  </tr></thead>
                  <tbody>
                    {proof.rows.map((row, index) => (
                      <tr key={row.label} className="border-b border-[var(--px-border)]">
                        <th scope="row" className="py-2 pr-3 font-medium text-[var(--px-ink)]">{proofRowLabels[isTh ? "th" : "en"][index]}</th>
                        <td className="px-3 py-2">{row.baseline}</td>
                        <td className="px-3 py-2">{row.promotion}</td>
                        <td className="py-2 pl-3">
                          {row.delta}
                          {row.exactRelativeChange && (
                            <span data-testid="h04-revenue-exact-relative" className="block text-[11px] text-[var(--px-muted)]">
                              {isTh ? `อัตราส่วนเทียบฐาน: ${row.exactRelativeChange}` : `Exact relative change: ${row.exactRelativeChange}`}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </div>

          <div className="min-w-0 border-l border-[var(--px-border)] pl-0 min-[920px]:pl-7">
            <p className="mb-2 font-mono text-[11px] text-[var(--px-text)]">
              {HOME_STUDIO_REFERENCE.proof.map.baseline.grossProfit} {thbDeltaFormat(revenueDelta)} − {formatThb(costDelta)} = {HOME_STUDIO_REFERENCE.proof.map.promotion.grossProfit}
            </p>
            <LazyEChartSurface
              option={bridgeOption}
              ariaLabel={isTh
                ? `แผนภาพสะพานกำไร: ฿70,000 บวกผลต่างรายได้ ${formatThb(revenueDelta)} ลบต้นทุนขายที่เพิ่ม ${formatThb(costDelta)} เหลือกำไรโปรโมชัน ${HOME_STUDIO_REFERENCE.proof.map.promotion.grossProfit}`
                : `Gross profit bridge: baseline ${HOME_STUDIO_REFERENCE.proof.map.baseline.grossProfit}, revenue change ${formatThb(revenueDelta)}, additional COGS ${formatThb(costDelta)}, promotion ${HOME_STUDIO_REFERENCE.proof.map.promotion.grossProfit}`}
              reducedMotion={effectiveReduced}
              className="h-[270px] w-full"
            />
            <div className="mt-1 flex flex-wrap justify-end gap-1.5" role="group" aria-label={isTh ? "เลือกขั้นของแผนภาพ" : "Select waterfall step"}>
              {([1, 2, 3, 4] as const).map((nextStep) => (
                <button
                  key={nextStep}
                  type="button"
                  aria-pressed={visibleStep === nextStep}
                  onClick={() => setStep(nextStep)}
                  className={`min-h-10 rounded px-3 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)] ${visibleStep === nextStep ? "border border-[var(--px-active-border)] bg-[var(--px-active-surface)] text-[var(--px-active-text)]" : "border border-[var(--px-control-border)] text-[var(--px-text)] hover:bg-[var(--px-surface-raised)]"}`}
                >
                  {isTh ? `ขั้น ${nextStep}` : `Step ${nextStep}`}
                </button>
              ))}
            </div>
          </div>
        </article>}

        {activeStory === 1 && <article id="h04-active-story" data-testid="h04-story-volume-profit" aria-labelledby="h04-volume-title" className="grid gap-8 py-[clamp(34px,5vw,62px)] min-[920px]:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] min-[920px]:items-center min-[920px]:gap-12">
          <div className="min-w-0 min-[920px]:order-1">
            <LazyEChartSurface
              option={volumeOption}
              ariaLabel={isTh
                ? `กำไรขั้นต้นกรณีฐาน ${formatThb(HOME_STUDIO_REFERENCE.baseline.scenario.grossProfitThb)} ที่จำนวนสมมติ ${HOME_STUDIO_REFERENCE.baseline.scenario.salesQuantity} ชิ้น เทียบกับราคาสูงและจำนวนสมมติ ${higherPrice.salesQuantity} ชิ้น ได้ ${formatThb(higherPrice.grossProfitThb)}`
                : `Gross profit comparison: baseline ${formatThb(HOME_STUDIO_REFERENCE.baseline.scenario.grossProfitThb)} at assumed quantity ${HOME_STUDIO_REFERENCE.baseline.scenario.salesQuantity}; higher price case ${formatThb(higherPrice.grossProfitThb)} at assumed quantity ${higherPrice.salesQuantity}`}
              reducedMotion={effectiveReduced}
              className="h-[250px] w-full"
            />
            <p className="mt-2 flex flex-wrap justify-between gap-x-5 gap-y-1 text-xs tabular-nums text-[var(--px-text)]">
              <span>
                {isTh ? "ฐาน · 100 ชิ้น: " : "Baseline · 100 units: "}
                <strong className="font-semibold text-[var(--px-ink)]">
                  {formatThb(HOME_STUDIO_REFERENCE.baseline.scenario.grossProfitThb)}
                </strong>
              </span>
              <span>
                {isTh ? "ราคา ฿2,200 · 80 ชิ้น: " : "฿2,200 price · 80 units: "}
                <strong className="font-semibold text-[var(--px-ink)]">
                  {formatThb(higherPrice.grossProfitThb)}
                </strong>
              </span>
            </p>
          </div>
          <div className="min-w-0 min-[920px]:order-0">
            <p className="font-mono text-xs text-[var(--px-active-text)]">02 / {isTh ? "จำนวนขายกับกำไร" : "Volume and profit"}</p>
            <h3 id="h04-volume-title" className="mt-3 max-w-xl text-2xl font-semibold leading-[1.25] tracking-tight text-[var(--px-ink)] sm:text-3xl">
              {isTh ? "ขายน้อยลง แต่กำไรขั้นต้นสูงขึ้นได้" : "Lower volume can still yield higher gross profit"}
            </h3>
            <p className="mt-3 max-w-xl text-sm leading-7 text-[var(--px-text)]">
              {isTh
                ? "กรณีราคา ฿2,200 และจำนวนขายที่สมมติ 80 ชิ้น มีกำไรขั้นต้นสูงกว่ากรณีฐาน 100 ชิ้น"
                : "The existing ฿2,200, 80-unit case has higher gross profit than the 100-unit baseline."}
            </p>
            <p className="mt-4 text-2xl font-semibold tabular-nums text-[var(--px-profit-text)]">
              {thbDeltaFormat(higherProfitDelta)} {isTh ? "เทียบกับฐาน" : "vs. baseline"}
            </p>
            <p className="mt-2 text-xs leading-6 text-[var(--px-muted)]">
              {isTh ? "จำนวนขายเป็นสมมติฐานแยกของแต่ละกรณี ไม่ใช่ผลของการเปลี่ยนราคา" : "Each quantity is an independent assumption, not an effect caused by the price change."}
            </p>
          </div>
        </article>}

        {activeStory === 2 && <article id="h04-active-story" data-testid="h04-story-feasibility" aria-labelledby="h04-feasibility-title" className="py-[clamp(34px,5vw,62px)]">
          <div className="grid gap-6 min-[920px]:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] min-[920px]:items-end min-[920px]:gap-12">
            <div>
              <p className="font-mono text-xs text-[var(--px-active-text)]">03 / {isTh ? "ขอบเขตที่ทำได้" : "Feasible boundary"}</p>
              <h3 id="h04-feasibility-title" className="mt-3 max-w-xl text-2xl font-semibold leading-[1.25] tracking-tight text-[var(--px-ink)] sm:text-3xl">
                {isTh ? "รู้ช่วงจำนวนที่ถึงเป้าภายใต้สต็อก" : "Know the target range within available stock"}
              </h3>
              <p className="mt-3 max-w-xl text-sm leading-7 text-[var(--px-text)]">
                {isTh
                  ? "ที่ราคา ฿1,800 ต้นทุน ฿1,300 และเป้ากำไร ฿70,000 จำนวนที่ทำได้คือ 140 ถึง 150 ชิ้น"
                  : "At ฿1,800 price, ฿1,300 unit cost and ฿70,000 gross profit target, the feasible quantity is 140 to 150 units."}
              </p>
              <p className="mt-3 text-xs leading-6 text-[var(--px-muted)]">
                {isTh ? "จำนวนขายเป็นค่าที่ผู้ใช้สมมติ · สต็อกจำกัดสูงสุด 150 ชิ้น" : "Sales quantity is an assumption · available stock caps the range at 150 units."}
              </p>
            </div>
            <div className="min-w-0">
              <p className="mb-1 text-right text-2xl font-semibold tabular-nums text-[var(--px-profit-text)]">
                {feasible.minQuantity}–{feasible.maxQuantity} {isTh ? "ชิ้น" : "units"}
              </p>
              <LazyEChartSurface
                option={feasibilityOption}
                ariaLabel={isTh
                  ? `แกนจำนวนขายจริงตั้งแต่ 0 ถึง ${feasible.maxQuantity} ชิ้น โดยช่วงที่ทำได้อยู่ระหว่าง ${feasible.minQuantity} ถึง ${feasible.maxQuantity} ชิ้น`
                  : `Linear sales quantity scale from 0 to ${feasible.maxQuantity} units; the feasible interval is ${feasible.minQuantity} to ${feasible.maxQuantity} units`}
                reducedMotion={effectiveReduced}
                className="h-[220px] w-full"
              />
            </div>
          </div>
        </article>}
        </div>
      </div>
    </section>
  );
}
