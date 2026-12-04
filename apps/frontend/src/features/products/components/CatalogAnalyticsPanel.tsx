"use client";

import { useState } from "react";
import type { ProductRecord } from "@pronexia/contracts";
import { formatRatioPercent, formatSatangToThb } from "../../../lib/format";

export interface CatalogAnalyticsPanelProps {
  items: ProductRecord[];
  pageNumber: number;
  search: string;
  statusFilter: string;
}

const CATEGORY_COLORS = [
  "var(--px-revenue)",
  "var(--px-cost)",
  "var(--px-inventory)",
  "var(--px-profit)",
  "var(--px-citron)",
];

function formatCompactThb(satang: bigint) {
  const thb = Number(satang) / 100;
  if (thb >= 1_000_000) return `${(thb / 1_000_000).toFixed(1)}M`;
  if (thb >= 1_000) return `${(thb / 1_000).toFixed(thb >= 10_000 ? 0 : 1)}k`;
  return Math.round(thb).toLocaleString("th-TH");
}

export function CatalogAnalyticsPanel({
  items,
  pageNumber,
  search,
  statusFilter,
}: CatalogAnalyticsPanelProps) {
  const totalCount = items.length;
  const knownCostItems = items.filter((p) => p.unitCostSatang !== null);
  const unknownCostCount = totalCount - knownCostItems.length;
  const knownZeroCostCount = knownCostItems.filter((p) => BigInt(p.unitCostSatang!) === 0n).length;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const activeProduct =
    knownCostItems.find((p) => p.id === selectedId) ?? knownCostItems[0] ?? null;

  const completenessPct = totalCount > 0 ? Math.round((knownCostItems.length / totalCount) * 100) : 0;
  const ringCircumference = 2 * Math.PI * 22;
  const ringOffset = ringCircumference * (1 - completenessPct / 100);

  // Category breakdown (current page)
  const categoryMap = new Map<string, number>();
  for (const item of items) {
    const cat = item.category?.trim() || "ไม่ระบุหมวดหมู่";
    categoryMap.set(cat, (categoryMap.get(cat) ?? 0) + 1);
  }
  const categories = Array.from(categoryMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  // Price distribution (all items on current page)
  const priceValues = items.map((p) => BigInt(p.unitPriceSatang));
  const minPrice = priceValues.reduce((m, v) => (v < m ? v : m), priceValues[0] ?? 0n);
  const maxPrice = priceValues.reduce((m, v) => (v > m ? v : m), priceValues[0] ?? 0n);
  const priceSpan = maxPrice - minPrice;

  // Scatter bounds (known price/cost pairs only; unknown-cost products excluded)
  const scatterPairs = knownCostItems.map((p) => {
    const price = BigInt(p.unitPriceSatang);
    const cost = BigInt(p.unitCostSatang!);
    const unitProfit = price - cost;
    const unitMargin =
      price > 0n ? { numerator: unitProfit.toString(), denominator: price.toString() } : null;
    return { product: p, price, cost, unitProfit, unitMargin };
  });

  const maxCoord = scatterPairs.reduce((m, pair) => {
    let next = m;
    if (pair.price > next) next = pair.price;
    if (pair.cost > next) next = pair.cost;
    return next;
  }, 100n);
  const axisMax = maxCoord + maxCoord / 10n;

  const svgW = 460;
  const svgH = 220;
  const padL = 56;
  const padR = 20;
  const padT = 16;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const xScatter = (cost: bigint) =>
    padL + (Number((cost * 10_000n) / (axisMax > 0n ? axisMax : 1n)) / 10_000) * plotW;
  const yScatter = (price: bigint) =>
    padT + plotH - (Number((price * 10_000n) / (axisMax > 0n ? axisMax : 1n)) / 10_000) * plotH;

  const ticks = [0n, axisMax / 2n, axisMax];
  const activePair = scatterPairs.find((pair) => pair.product.id === activeProduct?.id) ?? null;

  return (
    <section
      data-testid="products-catalog-analytics"
      aria-label="วิเคราะห์แคตตาล็อกหน้าปัจจุบัน"
      className="rounded-2xl border border-[var(--px-border)] bg-[linear-gradient(180deg,var(--px-surface)_0%,var(--px-canvas)_100%)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--px-border)] pb-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--px-ink)]">
            <span className="inline-block size-2.5 rounded-full bg-[var(--px-citron)] shadow-[0_0_8px_var(--px-citron)]" />
            Catalog Analytics — หน้าปัจจุบัน (หน้า {pageNumber})
          </h2>
          <p className="mt-0.5 text-xs text-[var(--px-muted)]" data-testid="catalog-analytics-scope">
            ขอบเขตข้อมูล: แสดง {totalCount} รายการในหน้านี้ · ทราบต้นทุน {knownCostItems.length}/{totalCount} รายการ
            {knownZeroCostCount > 0 ? ` (ต้นทุนศูนย์ที่ทราบค่า ${knownZeroCostCount} รายการ)` : ""}
            {search.trim() ? ` · ค้นหา “${search.trim()}”` : ""} · สถานะ: {statusFilter} ·
            ตัวเลขต่อหน่วยเชิงพรรณนาเท่านั้น ไม่ใช่รายได้หรือกำไรที่เกิดขึ้นจริง และไม่แทนข้อมูลทั้งแคตตาล็อก
          </p>
        </div>
      </div>

      {totalCount === 0 ? (
        <p className="mt-3 text-xs text-[var(--px-muted)]">ไม่มีสินค้าในหน้าปัจจุบันสำหรับแสดงการวิเคราะห์</p>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1.35fr]">
          {/* Left column: Completeness Donut + Category Breakdown + Price Distribution */}
          <div className="flex flex-col gap-3.5">
            {/* A. Data Completeness with Donut Gauge */}
            <figure
              data-testid="catalog-completeness-chart"
              className="flex items-center gap-4 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-3.5"
            >
              <svg viewBox="0 0 56 56" className="size-14 shrink-0" role="img" aria-label={`ความครบถ้วนของต้นทุน ${completenessPct}%`}>
                <circle cx="28" cy="28" r="22" fill="none" stroke="var(--px-canvas)" strokeWidth="6" />
                <circle
                  cx="28"
                  cy="28"
                  r="22"
                  fill="none"
                  stroke="var(--px-profit)"
                  strokeWidth="6"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  strokeLinecap="round"
                  transform="rotate(-90 28 28)"
                />
                <text x="28" y="31.5" textAnchor="middle" fill="var(--px-ink)" fontSize="11" fontWeight="700" fontFamily="monospace">
                  {completenessPct}%
                </text>
              </svg>
              <div className="min-w-0 flex-1">
                <figcaption className="text-xs font-semibold text-[var(--px-ink)]">
                  ความครบถ้วนของต้นทุน (n = {totalCount})
                </figcaption>
                <div className="mt-2 flex flex-wrap gap-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[var(--px-profit-text)]">
                    <span className="inline-block size-2 rounded-full bg-[var(--px-profit)]" />
                    ทราบต้นทุน {knownCostItems.length}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[var(--px-unknown-text)]">
                    <span className="inline-block size-2 rounded-full bg-[var(--px-unknown-text)]" />
                    ไม่ทราบ (null) {unknownCostCount}
                  </span>
                </div>
              </div>
            </figure>

            {/* Category Breakdown Bar Chart */}
            <figure
              data-testid="catalog-category-breakdown"
              className="rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-3.5"
            >
              <figcaption className="mb-2.5 flex items-center justify-between text-xs font-semibold text-[var(--px-ink)]">
                <span>แบ่งประเภทตามหมวดหมู่ (หน้าปัจจุบัน)</span>
                <span className="font-mono text-[11px] text-[var(--px-muted)]">{categories.length} หมวด</span>
              </figcaption>
              <div className="space-y-2">
                {categories.map(([catName, count], idx) => {
                  const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length]!;
                  const pct = Math.round((count / totalCount) * 100);
                  return (
                    <div key={catName} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-1.5 truncate text-[var(--px-text)]">
                          <span className="inline-block size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                          <span className="truncate">{catName}</span>
                        </span>
                        <span className="font-mono tabular-nums text-[var(--px-muted)]">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[var(--px-canvas)]">
                        <div className="px-anim-bar h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </figure>

            {/* B. Price Distribution Dot Plot */}
            <figure
              data-testid="catalog-price-distribution"
              className="rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-3.5"
            >
              <figcaption className="flex items-center justify-between text-xs font-semibold text-[var(--px-ink)]">
                <span>การกระจายราคาขาย (THB, n = {totalCount})</span>
                <span className="rounded-full bg-[var(--px-revenue)]/15 px-2 py-0.5 font-mono text-[10px] text-[var(--px-revenue-text)]">
                  Dot plot
                </span>
              </figcaption>
              <div
                role="img"
                aria-label={`การกระจายราคาขายหน้าปัจจุบัน ${totalCount} รายการ ตั้งแต่ ${formatSatangToThb(minPrice.toString())} ถึง ${formatSatangToThb(maxPrice.toString())}`}
                className="mt-2"
              >
                <svg viewBox="0 0 320 46" className="h-12 w-full">
                  <line x1="16" y1="23" x2="304" y2="23" stroke="var(--px-border-strong)" strokeWidth="2" strokeLinecap="round" />
                  {items.map((item) => {
                    const p = BigInt(item.unitPriceSatang);
                    const ratio =
                      priceSpan === 0n ? 0.5 : Number(((p - minPrice) * 10_000n) / priceSpan) / 10_000;
                    const cx = 16 + ratio * 288;
                    return (
                      <circle
                        key={item.id}
                        cx={cx}
                        cy={23}
                        r={5}
                        fill={item.unitCostSatang === null ? "var(--px-unknown-text)" : "var(--px-revenue)"}
                        fillOpacity="0.9"
                        stroke="var(--px-surface)"
                        strokeWidth="1.5"
                      >
                        <title>{`${item.sku} · ${item.name}: ${formatSatangToThb(item.unitPriceSatang)}`}</title>
                      </circle>
                    );
                  })}
                </svg>
              </div>
              <div className="flex justify-between font-mono text-[11px] tabular-nums text-[var(--px-muted)]">
                <span>ต่ำสุด {formatSatangToThb(minPrice.toString())}</span>
                <span>สูงสุด {formatSatangToThb(maxPrice.toString())}</span>
              </div>
            </figure>
          </div>

          {/* Right column: Full-axis Price vs Cost Scatter + Unit Economics Inspector */}
          <figure
            data-testid="catalog-price-cost-scatter"
            className="flex flex-col justify-between rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-4"
          >
            <figcaption className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--px-ink)]">
              <span className="flex items-center gap-2">
                <span className="inline-block size-2.5 rounded-full bg-[var(--px-profit)]" />
                แผนภาพราคาขาย vs ต้นทุน (n = {scatterPairs.length})
              </span>
              <span className="rounded-full bg-[var(--px-cost)]/15 px-2 py-0.5 font-mono text-[10px] text-[var(--px-cost-text)]">
                เฉพาะสินค้าที่ทราบต้นทุน
              </span>
            </figcaption>
            {scatterPairs.length === 0 ? (
              <p className="my-8 text-center text-xs text-[var(--px-muted)]">
                ไม่มีสินค้าที่ทราบต้นทุนในหน้านี้ (ไม่วางสินค้าที่ไม่ทราบต้นทุนไว้ที่ศูนย์)
              </p>
            ) : (
              <>
                <div
                  role="img"
                  aria-label={`แผนภาพกระจายราคาขายเทียบต้นทุน ${scatterPairs.length} รายการที่ทราบต้นทุนในหน้าปัจจุบัน พร้อมเส้นอ้างอิงราคาเท่ากับต้นทุน`}
                  className="mt-2"
                >
                  <svg viewBox={`0 0 ${svgW} ${svgH}`} className="h-52 w-full">
                    {/* Gridlines & Axis Ticks */}
                    {ticks.map((t, i) => {
                      const gx = xScatter(t);
                      const gy = yScatter(t);
                      return (
                        <g key={i}>
                          <line x1={padL} y1={gy} x2={svgW - padR} y2={gy} stroke="var(--px-border)" strokeDasharray="2 3" />
                          <line x1={gx} y1={padT} x2={gx} y2={padT + plotH} stroke="var(--px-border)" strokeDasharray="2 3" />
                          <text x={padL - 8} y={gy + 3.5} textAnchor="end" fill="var(--px-muted)" fontSize="9.5" fontFamily="monospace">
                            {formatCompactThb(t)}
                          </text>
                          <text x={gx} y={padT + plotH + 14} textAnchor="middle" fill="var(--px-muted)" fontSize="9.5" fontFamily="monospace">
                            {formatCompactThb(t)}
                          </text>
                        </g>
                      );
                    })}

                    {/* Axes */}
                    <line x1={padL} y1={padT + plotH} x2={svgW - padR} y2={padT + plotH} stroke="var(--px-border-strong)" />
                    <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="var(--px-border-strong)" />

                    {/* Equal price = cost reference line */}
                    <line
                      x1={padL}
                      y1={padT + plotH}
                      x2={svgW - padR}
                      y2={padT}
                      stroke="var(--px-citron)"
                      strokeWidth="1.5"
                      strokeDasharray="5 4"
                      strokeOpacity="0.7"
                    />
                    <text x={svgW - padR - 4} y={padT + 14} textAnchor="end" fill="var(--px-citron)" fontSize="9.5" fontFamily="monospace">
                      ราคา = ต้นทุน (0%)
                    </text>

                    {/* Axis titles */}
                    <text x={padL + plotW / 2} y={svgH - 4} textAnchor="middle" fill="var(--px-cost-text)" fontSize="10">
                      ต้นทุนต่อชิ้น (THB) →
                    </text>
                    <text
                      x="12"
                      y={padT + plotH / 2}
                      textAnchor="middle"
                      fill="var(--px-revenue-text)"
                      fontSize="10"
                      transform={`rotate(-90 12 ${padT + plotH / 2})`}
                    >
                      ราคาขาย (THB)
                    </text>

                    {/* Scatter points */}
                    {scatterPairs.map((pair) => {
                      const isSelected = pair.product.id === activeProduct?.id;
                      return (
                        <circle
                          key={pair.product.id}
                          cx={xScatter(pair.cost)}
                          cy={yScatter(pair.price)}
                          r={isSelected ? 7 : 5}
                          tabIndex={0}
                          role="button"
                          aria-label={`${pair.product.sku} ${pair.product.name}: ราคา ${formatSatangToThb(pair.price.toString())}, ต้นทุน ${formatSatangToThb(pair.cost.toString())}`}
                          onMouseEnter={() => setSelectedId(pair.product.id)}
                          onFocus={() => setSelectedId(pair.product.id)}
                          onClick={() => setSelectedId(pair.product.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setSelectedId(pair.product.id);
                            }
                          }}
                          fill={pair.unitProfit < 0n ? "var(--px-negative)" : isSelected ? "var(--px-citron)" : "var(--px-profit)"}
                          stroke={isSelected ? "var(--px-ink)" : "var(--px-surface)"}
                          strokeWidth={isSelected ? 2.5 : 1.5}
                          className="px-anim-dot cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
                        />
                      );
                    })}
                  </svg>
                </div>
                {activePair && (
                  <div
                    data-testid="catalog-scatter-inspector"
                    aria-live="polite"
                    className="mt-2 rounded-lg border border-[var(--px-border)] bg-[var(--px-canvas)] px-3 py-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="truncate font-semibold text-[var(--px-ink)]">
                        {activePair.product.sku} · {activePair.product.name}
                      </p>
                      {activePair.product.category && (
                        <span className="rounded-full bg-[var(--px-inventory)]/15 px-2 py-0.5 text-[10px] font-medium text-[var(--px-inventory-text)]">
                          {activePair.product.category}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-mono text-[11px] tabular-nums text-[var(--px-muted)]">
                      ราคา <span className="text-[var(--px-revenue-text)]">{formatSatangToThb(activePair.price.toString())}</span> · ต้นทุน{" "}
                      <span className="text-[var(--px-cost-text)]">{formatSatangToThb(activePair.cost.toString())}</span>
                    </p>
                    <p
                      className={`mt-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                        activePair.unitProfit < 0n ? "text-[var(--px-negative-text)]" : "text-[var(--px-profit-text)]"
                      }`}
                    >
                      กำไรต่อหน่วย: {formatSatangToThb(activePair.unitProfit.toString())} · มาร์จินต่อหน่วย:{" "}
                      {activePair.unitMargin ? formatRatioPercent(activePair.unitMargin) : "คำนวณไม่ได้ (ราคาเป็น 0)"}
                    </p>
                  </div>
                )}
              </>
            )}
          </figure>
        </div>
      )}
    </section>
  );
}
