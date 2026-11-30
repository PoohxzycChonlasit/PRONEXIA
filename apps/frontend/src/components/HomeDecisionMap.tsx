"use client";

import { useState } from "react";
import { formatExactPercentagePoints, formatPercentagePoints } from "../lib/format";
import { DsFinancialBarTexture } from "./ds/DsFinancialBarTexture";

export type HomeDecisionCase = {
  id: "baseline" | "promotion";
  title: string;
  context: string;
  price: string;
  assumedQuantity: string;
  revenue: string;
  cogs: string;
  grossProfit: string;
  grossMargin: string;
  grossMarginRatio: string;
  cogsWidth: string;
  grossProfitWidth: string;
};

export function HomeDecisionMap({
  baseline,
  promotion,
  delta,
}: {
  baseline: HomeDecisionCase;
  promotion: HomeDecisionCase;
  delta: { revenue: string; grossProfit: string; grossMarginPercentagePoints: { numerator: string; denominator: string } };
}) {
  const [selectedId, setSelectedId] = useState<HomeDecisionCase["id"]>("promotion");
  const selectedCase = selectedId === "baseline" ? baseline : promotion;
  const cases = [baseline, promotion];

  return (
    <section className="home-map min-w-0" aria-labelledby="home-story-title">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-white/20 pb-5">
        <div className="min-w-0">
          <p className="home-eyebrow">01 / กรณีสาธิต · เสื้อยืดคอตตอน</p>
          <h2 id="home-story-title" className="mt-2 text-xl font-semibold tracking-tight text-[var(--px-ink)] sm:text-2xl">
            รายรับเพิ่ม แต่กำไรขั้นต้นลด
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--px-text)]">
            เปลี่ยนราคาแล้วดูตัวเลขแต่ละกรณีแยกกัน จำนวนขายเป็นสมมติฐาน ไม่ใช่ผลที่เกิดจากราคา
          </p>
        </div>
        <div className="grid min-w-[13rem] grid-cols-2 gap-5 sm:min-w-[18rem]">
          <div>
            <p className="text-xs text-[var(--px-muted)]">รายรับ · โปรโมชันเทียบฐาน</p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--px-revenue-text)]">{delta.revenue}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--px-muted)]">กำไรขั้นต้น · โปรโมชันเทียบฐาน</p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--px-negative-text)]">{delta.grossProfit}</p>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--px-muted)]">เน้นดูกรณี</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="เลือกกรณีตัวอย่าง">
          {cases.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={selectedId === item.id}
              onClick={() => setSelectedId(item.id)}
              className={`min-h-11 rounded-full border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)] ${
                selectedId === item.id
                  ? "border-[var(--px-citron)] bg-[var(--px-citron)] text-[var(--px-graphite)]"
                  : "border-white/30 text-[var(--px-ink)] hover:border-white/60 hover:bg-white/5"
              }`}
            >
              {item.title}
            </button>
          ))}
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        เน้นกรณี{selectedCase.title}: ราคา {selectedCase.price} จำนวนขายที่สมมติ {selectedCase.assumedQuantity} ชิ้น
      </p>

      <figure className="mt-5" aria-labelledby="home-map-caption">
        <figcaption id="home-map-caption" className="mb-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--px-muted)]">
          <span>ความยาวแถบเทียบกับรายรับสูงสุดในสองกรณี · หน่วยเงินบาท</span>
          <span className="inline-flex flex-wrap gap-x-4 gap-y-2" aria-label="คำอธิบายสี">
            <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="size-2.5 rounded-sm bg-[var(--px-cost)]" />ต้นทุนขาย</span>
            <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="size-2.5 rounded-sm bg-[var(--px-profit)]" />กำไรขั้นต้น</span>
          </span>
        </figcaption>

        <div className="relative">
          <div className="relative">
            {cases.map((item) => {
              const selected = selectedId === item.id;
              const costShare = Number.parseFloat(item.cogsWidth);
              const grossProfitShare = Number.parseFloat(item.grossProfitWidth);
              return (
                <article
                  key={item.id}
                  data-selected={selected}
                  aria-label={`${item.title}: ${item.context}`}
                  className={`relative grid min-w-0 gap-3 border-t border-white/15 border-l-2 py-4 pl-3 sm:grid-cols-[minmax(10rem,0.75fr)_minmax(0,1.7fr)_minmax(13rem,1fr)] sm:items-center sm:gap-5 ${selected ? "border-l-[var(--px-citron)]" : "border-l-transparent"}`}
                >
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[var(--px-ink)]">{item.title}</h3>
                    <p className="mt-1 text-xs leading-5 text-[var(--px-muted)]">{item.context}</p>
                    <p className="mt-1 text-xs text-[var(--px-text)]">ขาย {item.price} · สมมติ {item.assumedQuantity} ชิ้น</p>
                  </div>

                  <div className="min-w-0" aria-hidden="true">
                    <div data-testid={`home-bar-${item.id}`} className="relative isolate h-8 w-full overflow-hidden rounded-sm bg-white/10">
                      <div className="flex h-full w-full">
                        <span data-segment="cost" className="h-full shrink-0 border-r-2 border-dashed border-[var(--px-graphite)]/70 bg-[var(--px-cost)]" style={{ width: item.cogsWidth }} />
                        <span data-segment="profit" className="h-full shrink-0 bg-[var(--px-profit)]" style={{ width: item.grossProfitWidth }} />
                      </div>
                      <DsFinancialBarTexture id={item.id} costShare={costShare} grossProfitShare={grossProfitShare} selected={selected} />
                    </div>
                  </div>

                  <dl className="grid min-w-0 grid-cols-3 gap-x-2 border-t border-white/10 pt-3 text-xs sm:border-0 sm:pt-0">
                    <div className="min-w-0">
                      <dt className="text-[var(--px-muted)]">รายรับ</dt>
                      <dd className="mt-1 break-words font-mono font-semibold tabular-nums text-[var(--px-revenue-text)]">{item.revenue}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[var(--px-muted)]">ต้นทุน</dt>
                      <dd className="mt-1 break-words font-mono font-semibold tabular-nums text-[var(--px-cost-text)]">{item.cogs}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[var(--px-muted)]">กำไร</dt>
                      <dd className="mt-1 break-words font-mono font-semibold tabular-nums text-[var(--px-profit-text)]">{item.grossProfit}</dd>
                    </div>
                  </dl>
                </article>
              );
            })}
          </div>
        </div>
      </figure>

      <div className="mt-5 flex flex-wrap items-start justify-between gap-4 border-t border-white/20 pt-4">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[var(--px-ink)]">
            อัตรากำไรขั้นต้น: 35% → 27.78%
          </p>
          <p className="mt-1 text-xs leading-5 text-[var(--px-muted)]">
            เปลี่ยน {formatPercentagePoints(delta.grossMarginPercentagePoints)} · ค่าเต็ม {formatExactPercentagePoints(delta.grossMarginPercentagePoints)}
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-white/25 px-3 py-1 text-xs text-[var(--px-text)]">
          {selectedCase.title} · {selectedCase.grossMargin} ({selectedCase.grossMarginRatio})
        </span>
      </div>
    </section>
  );
}
