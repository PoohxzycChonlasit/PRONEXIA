"use client";

import { useState } from "react";
import type { ProductRecord } from "@pronexia/contracts";
import { LazyEChartSurface } from "../../../components/charts/LazyEChartSurface";
import type { PronexiaEChartsOption } from "../../../components/charts/EChartSurface";
import { createBigIntCoordinateScale } from "../../../components/charts/bigint-coordinate-scale";
import { formatRatioPercent, formatSatangToThb } from "../../../lib/format";
import { useAppLocale } from "../../../lib/app-locale";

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
  "var(--px-active-fill)",
];

function formatNumericTick(value: number, decimals = 2) {
  if (!Number.isFinite(value)) return "—";
  if (Math.abs(value) >= 1_000_000_000_000) return value.toExponential(2);
  return new Intl.NumberFormat("th-TH", { maximumFractionDigits: decimals }).format(value);
}

function formatCompactTick(value: number) {
  if (!Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(abs >= 10_000 ? 0 : 1)}k`;
  return formatNumericTick(value, 2);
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

export function CatalogAnalyticsPanel({
  items,
  pageNumber,
  search,
  statusFilter,
}: CatalogAnalyticsPanelProps) {
  const { isTh } = useAppLocale();
  const totalCount = items.length;
  const knownCostItems = items.filter((product) => product.unitCostSatang !== null);
  const unknownCostCount = totalCount - knownCostItems.length;
  const knownZeroCostCount = knownCostItems.filter((product) => BigInt(product.unitCostSatang!) === 0n).length;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const activeProduct = knownCostItems.find((product) => product.id === selectedId) ?? knownCostItems[0] ?? null;

  const completenessPct = totalCount > 0 ? Math.round((knownCostItems.length / totalCount) * 100) : 0;

  // Category breakdown (current page)
  const categoryMap = new Map<string, number>();
  for (const item of items) {
    const category = item.category?.trim() || (isTh ? "ไม่ระบุหมวดหมู่" : "Uncategorized");
    categoryMap.set(category, (categoryMap.get(category) ?? 0) + 1);
  }
  const categories = Array.from(categoryMap.entries())
    .sort((left, right) => right[1] - left[1])
    .slice(0, 5)
    .map(([name, count], index) => ({ name, count, color: CATEGORY_COLORS[index % CATEGORY_COLORS.length]! }));

  // Price distribution (all items on current page)
  const priceValues = items.map((product) => BigInt(product.unitPriceSatang));
  const minPrice = priceValues.reduce((min, value) => value < min ? value : min, priceValues[0] ?? 0n);
  const maxPrice = priceValues.reduce((max, value) => value > max ? value : max, priceValues[0] ?? 0n);
  const priceScale = createBigIntCoordinateScale(priceValues, 2);
  const priceCoordinates = priceValues.map((value) => priceScale.toCoordinate(value));

  // Scatter bounds use known price/cost pairs only; unknown-cost products remain outside the plot.
  const scatterPairs = knownCostItems.map((product) => {
    const price = BigInt(product.unitPriceSatang);
    const cost = BigInt(product.unitCostSatang!);
    const unitProfit = price - cost;
    const unitMargin = price > 0n ? { numerator: unitProfit.toString(), denominator: price.toString() } : null;
    return { product, price, cost, unitProfit, unitMargin };
  });
  const maxCoord = scatterPairs.reduce((max, pair) => {
    let next = max;
    if (pair.price > next) next = pair.price;
    if (pair.cost > next) next = pair.cost;
    return next;
  }, 100n);
  const axisMax = maxCoord + maxCoord / 10n;
  const scatterScale = createBigIntCoordinateScale([
    ...scatterPairs.flatMap((pair) => [pair.price, pair.cost]),
    axisMax,
  ], 2);
  const axisMaxCoordinate = Math.max(1, scatterScale.toCoordinate(axisMax));
  const activePair = scatterPairs.find((pair) => pair.product.id === activeProduct?.id) ?? null;
  const categoryOption: PronexiaEChartsOption = {
    grid: { left: 8, right: 16, top: 8, bottom: 32, containLabel: true },
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      formatter: (params) => {
        const index = tooltipDataIndex(params);
        const category = index === null ? undefined : categories[index];
        if (!category) return "";
        const percentage = totalCount > 0 ? Math.round((category.count / totalCount) * 100) : 0;
        return `${escapeTooltipText(category.name)}<br/><strong>${category.count} (${percentage}%)</strong>`;
      },
    },
    xAxis: {
      type: "value",
      name: isTh ? "รายการ" : "Items",
      nameLocation: "middle",
      nameGap: 22,
      min: 0,
      max: Math.max(1, ...categories.map((category) => category.count)),
      axisLine: { lineStyle: { color: "var(--px-border-strong)" } },
      axisLabel: { color: "var(--px-muted)", formatter: (value) => formatNumericTick(Number(value), 0) },
      splitLine: { lineStyle: { color: "var(--px-border)" } },
    },
    yAxis: {
      type: "category",
      inverse: true,
      data: categories.map((category) => category.name),
      axisLine: { lineStyle: { color: "var(--px-border-strong)" } },
      axisTick: { show: false },
      axisLabel: { color: "var(--px-text)", width: 110, overflow: "truncate" },
    },
    series: [{
      type: "bar",
      barMaxWidth: 18,
      data: categories.map((category) => ({ value: category.count, itemStyle: { color: category.color } })),
    }],
  };
  const completenessOption: PronexiaEChartsOption = {
    tooltip: {
      trigger: "item",
      formatter: (params) => {
        const index = tooltipDataIndex(params);
        if (index === 0) return isTh ? `ทราบต้นทุน<br/><strong>${knownCostItems.length} รายการ</strong>` : `Known cost<br/><strong>${knownCostItems.length} items</strong>`;
        if (index === 1) return isTh ? `ไม่ทราบต้นทุน (null)<br/><strong>${unknownCostCount} รายการ</strong>` : `Unknown cost (null)<br/><strong>${unknownCostCount} items</strong>`;
        return "";
      },
    },
    series: [{
      type: "pie",
      radius: ["66%", "88%"],
      center: ["50%", "50%"],
      label: { show: false },
      labelLine: { show: false },
      data: [
        { name: isTh ? "ทราบต้นทุน" : "Known cost", value: knownCostItems.length, itemStyle: { color: "var(--px-profit)" } },
        { name: isTh ? "ไม่ทราบต้นทุน (null)" : "Unknown cost (null)", value: unknownCostCount, itemStyle: { color: "var(--px-unknown-text)" } },
      ],
    }],
  };
  const priceDistributionOption: PronexiaEChartsOption = {
    grid: { left: 8, right: 12, top: 10, bottom: 36, containLabel: true },
    tooltip: {
      trigger: "item",
      formatter: (params) => {
        const index = tooltipDataIndex(params);
        const product = index === null ? undefined : items[index];
        return product
          ? isTh
            ? `${escapeTooltipText(product.sku)} · ${escapeTooltipText(product.name)}<br/>ราคา: <strong>${formatSatangToThb(product.unitPriceSatang)}</strong><br/>ต้นทุน: ${product.unitCostSatang === null ? "ไม่ทราบ" : formatSatangToThb(product.unitCostSatang)}`
            : `${escapeTooltipText(product.sku)} · ${escapeTooltipText(product.name)}<br/>Price: <strong>${formatSatangToThb(product.unitPriceSatang)}</strong><br/>Cost: ${product.unitCostSatang === null ? "Unknown" : formatSatangToThb(product.unitCostSatang)}`
          : "";
      },
    },
    xAxis: {
      type: "value",
      name: priceScale.axisName("THB"),
      nameLocation: "middle",
      nameGap: 24,
      ...(minPrice !== maxPrice ? { min: priceScale.toCoordinate(minPrice), max: priceScale.toCoordinate(maxPrice) } : {}),
      axisLine: { lineStyle: { color: "var(--px-border-strong)" } },
      axisLabel: { color: "var(--px-muted)", formatter: (value) => formatCompactTick(Number(value)) },
      splitLine: { show: false },
    },
    yAxis: {
      type: "value",
      min: -1,
      max: 1,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { show: false },
      splitLine: { show: false },
    },
    series: [{
      type: "scatter",
      symbolSize: 9,
      data: items.map((product, index) => ({
        name: `${product.sku} · ${product.name}`,
        value: [priceCoordinates[index], 0],
        itemStyle: { color: product.unitCostSatang === null ? "var(--px-unknown-text)" : "var(--px-revenue)" },
      })),
    }],
  };
  const scatterOption: PronexiaEChartsOption = {
    grid: { left: 62, right: 24, top: 18, bottom: 48, containLabel: true },
    tooltip: {
      trigger: "item",
      formatter: (params) => {
        const index = tooltipDataIndex(params);
        const pair = index === null ? undefined : scatterPairs[index];
        return pair
          ? isTh
            ? `${escapeTooltipText(pair.product.sku)} · ${escapeTooltipText(pair.product.name)}<br/>ราคา: <strong>${formatSatangToThb(pair.price.toString())}</strong><br/>ต้นทุน: ${formatSatangToThb(pair.cost.toString())}<br/>กำไรต่อหน่วย: ${formatSatangToThb(pair.unitProfit.toString())}<br/>มาร์จินต่อหน่วย: ${pair.unitMargin ? escapeTooltipText(formatRatioPercent(pair.unitMargin)) : "คำนวณไม่ได้ (ราคาเป็น 0)"}`
            : `${escapeTooltipText(pair.product.sku)} · ${escapeTooltipText(pair.product.name)}<br/>Price: <strong>${formatSatangToThb(pair.price.toString())}</strong><br/>Cost: ${formatSatangToThb(pair.cost.toString())}<br/>Unit profit: ${formatSatangToThb(pair.unitProfit.toString())}<br/>Unit margin: ${pair.unitMargin ? escapeTooltipText(formatRatioPercent(pair.unitMargin)) : "N/A (price is 0)"}`
          : "";
      },
    },
    xAxis: {
      type: "value",
      name: scatterScale.axisName(isTh ? "ต้นทุนต่อชิ้น (THB)" : "Unit Cost (THB)"),
      nameLocation: "middle",
      nameGap: 30,
      min: 0,
      max: axisMaxCoordinate,
      axisLine: { lineStyle: { color: "var(--px-border-strong)" } },
      axisLabel: { color: "var(--px-cost-text)", formatter: (value) => formatCompactTick(Number(value)) },
      splitLine: { lineStyle: { color: "var(--px-border)", type: "dashed" } },
    },
    yAxis: {
      type: "value",
      name: scatterScale.axisName(isTh ? "ราคาขาย (THB)" : "Selling Price (THB)"),
      nameLocation: "middle",
      nameGap: 42,
      min: 0,
      max: axisMaxCoordinate,
      axisLine: { lineStyle: { color: "var(--px-border-strong)" } },
      axisLabel: { color: "var(--px-revenue-text)", formatter: (value) => formatCompactTick(Number(value)) },
      splitLine: { lineStyle: { color: "var(--px-border)", type: "dashed" } },
    },
    series: [{
      type: "scatter",
      symbolSize: 8,
      data: scatterPairs.map((pair) => {
        const isSelected = pair.product.id === activeProduct?.id;
        const toneColor = pair.unitProfit < 0n ? "var(--px-negative)" : pair.unitProfit === 0n ? "var(--px-muted)" : "var(--px-profit)";
        return {
          name: `${pair.product.sku} · ${pair.product.name}`,
          value: [scatterScale.toCoordinate(pair.cost), scatterScale.toCoordinate(pair.price)],
          itemStyle: {
            color: isSelected ? "var(--px-active-fill)" : toneColor,
            borderColor: isSelected ? "var(--px-ink)" : "var(--px-surface)",
            borderWidth: isSelected ? 2 : 1,
          },
        };
      }),
      markLine: {
        silent: true,
        symbol: ["none", "none"],
        lineStyle: { color: "var(--px-active-text)", type: "dashed", opacity: 0.8 },
        label: { formatter: isTh ? "ราคา = ต้นทุน" : "Price = Cost", color: "var(--px-active-text)" },
        data: [[{ coord: [0, 0] }, { coord: [axisMaxCoordinate, axisMaxCoordinate] }]],
      },
    }],
  };

  return (
    <section
      data-testid="products-catalog-analytics"
      aria-label={isTh ? "วิเคราะห์แคตตาล็อกหน้าปัจจุบัน" : "Current page catalog analytics"}
      className="rounded-2xl border border-[var(--px-border)] bg-[linear-gradient(180deg,var(--px-surface)_0%,var(--px-canvas)_100%)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--px-border)] pb-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--px-ink)]">
            <span className="inline-block size-2.5 rounded-full bg-[var(--px-active-fill)] shadow-[0_0_8px_var(--px-active-fill)]" />
            {isTh ? `Catalog Analytics — หน้าปัจจุบัน (หน้า ${pageNumber})` : `Catalog Analytics — Current Page (Page ${pageNumber})`}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--px-muted)]" data-testid="catalog-analytics-scope">
            {isTh ? (
              <>
                ขอบเขตข้อมูล: แสดง {totalCount} รายการในหน้านี้ · ทราบต้นทุน {knownCostItems.length}/{totalCount} รายการ
                {knownZeroCostCount > 0 ? ` (ต้นทุนศูนย์ที่ทราบค่า ${knownZeroCostCount} รายการ)` : ""}
                {search.trim() ? ` · ค้นหา “${search.trim()}”` : ""} · สถานะ: {statusFilter} ·
                ตัวเลขต่อหน่วยเชิงพรรณนาเท่านั้น ไม่ใช่รายได้หรือกำไรที่เกิดขึ้นจริง และไม่แทนข้อมูลทั้งแคตตาล็อก
              </>
            ) : (
              <>
                Scope: Showing {totalCount} items on this page · Known cost {knownCostItems.length}/{totalCount} items
                {knownZeroCostCount > 0 ? ` (${knownZeroCostCount} known zero-cost items)` : ""}
                {search.trim() ? ` · Search “${search.trim()}”` : ""} · Status: {statusFilter} ·
                Descriptive per-unit figures only; not realized revenue or profit, and not representative of the entire catalog.
              </>
            )}
          </p>
        </div>
      </div>

      {totalCount === 0 ? (
        <p className="mt-3 text-xs text-[var(--px-muted)]">
          {isTh ? "ไม่มีสินค้าในหน้าปัจจุบันสำหรับแสดงการวิเคราะห์" : "No products on the current page to analyze"}
        </p>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1.35fr]">
          <div className="flex min-w-0 flex-col gap-3.5">
            <figure
              data-testid="catalog-completeness-chart"
              className="flex items-center gap-4 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-3.5"
            >
              <div data-testid="catalog-completeness-plot" data-chart-point-count="2" className="size-14 shrink-0">
                <LazyEChartSurface
                  option={completenessOption}
                  ariaLabel={
                    isTh
                      ? `ความครบถ้วนของต้นทุน: ทราบ ${knownCostItems.length} รายการ (${completenessPct}%), ไม่ทราบ ${unknownCostCount} รายการ`
                      : `Cost completeness: ${knownCostItems.length} known (${completenessPct}%), ${unknownCostCount} unknown`
                  }
                  className="h-full"
                />
              </div>
              <div className="min-w-0 flex-1">
                <figcaption className="text-xs font-semibold text-[var(--px-ink)]">
                  {isTh ? `ความครบถ้วนของต้นทุน (n = ${totalCount})` : `Cost Completeness (n = ${totalCount})`}
                </figcaption>
                <div className="mt-2 flex flex-wrap gap-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[var(--px-profit-text)]">
                    <span className="inline-block size-2 rounded-full bg-[var(--px-profit)]" />
                    {isTh ? `ทราบต้นทุน ${knownCostItems.length}` : `Known cost ${knownCostItems.length}`}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[var(--px-unknown-text)]">
                    <span className="inline-block size-2 rounded-full bg-[var(--px-unknown-text)]" />
                    {isTh ? `ไม่ทราบ (null) ${unknownCostCount}` : `Unknown (null) ${unknownCostCount}`}
                  </span>
                </div>
              </div>
            </figure>

            <figure
              data-testid="catalog-category-breakdown"
              className="rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-3.5"
            >
              <figcaption className="mb-2.5 flex items-center justify-between text-xs font-semibold text-[var(--px-ink)]">
                <span>{isTh ? "แบ่งประเภทตามหมวดหมู่ (หน้าปัจจุบัน)" : "Category Breakdown (Current Page)"}</span>
                <span className="font-mono text-[11px] text-[var(--px-muted)]">
                  {isTh ? `${categories.length} หมวด` : `${categories.length} categories`}
                </span>
              </figcaption>
              <div data-testid="catalog-category-breakdown-plot" data-chart-point-count={categories.length} className="h-36 min-w-0">
                <LazyEChartSurface
                  option={categoryOption}
                  ariaLabel={
                    isTh
                      ? `จำนวนสินค้าตามหมวดหมู่ ${categories.map(({ name, count }) => `${name} ${count}`).join(", ")}`
                      : `Product count by category ${categories.map(({ name, count }) => `${name} ${count}`).join(", ")}`
                  }
                  className="h-full"
                />
              </div>
              <table className="mt-1 w-full text-xs">
                <caption className="sr-only">
                  {isTh ? "จำนวนและสัดส่วนของหมวดหมู่ที่แสดงในกราฟ" : "Counts and shares of categories shown in the chart"}
                </caption>
                <thead className="sr-only">
                  <tr>
                    <th scope="col">{isTh ? "หมวดหมู่" : "Category"}</th>
                    <th scope="col">{isTh ? "รายการ" : "Items"}</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((category) => {
                    const percentage = Math.round((category.count / totalCount) * 100);
                    return (
                      <tr key={category.name} data-testid="catalog-category-row" data-chart-value={category.count}>
                        <th scope="row" className="py-1 text-left font-medium text-[var(--px-text)]">
                          <span className="mr-2 inline-block size-2 rounded-full" style={{ backgroundColor: category.color }} />
                          {category.name}
                        </th>
                        <td className="py-1 text-right font-mono tabular-nums text-[var(--px-muted)]">{category.count} ({percentage}%)</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </figure>

            <figure
              data-testid="catalog-price-distribution"
              className="rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-3.5"
            >
              <figcaption className="flex items-center justify-between text-xs font-semibold text-[var(--px-ink)]">
                <span>{isTh ? `การกระจายราคาขาย (THB, n = ${totalCount})` : `Selling Price Distribution (THB, n = ${totalCount})`}</span>
                <span className="rounded-full bg-[var(--px-revenue)]/15 px-2 py-0.5 font-mono text-[10px] text-[var(--px-revenue-text)]">Dot plot</span>
              </figcaption>
              <div data-testid="catalog-price-distribution-plot" data-chart-point-count={items.length} className="mt-2 h-16 min-w-0">
                <LazyEChartSurface
                  option={priceDistributionOption}
                  ariaLabel={
                    isTh
                      ? `การกระจายราคาขายหน้าปัจจุบัน ${totalCount} รายการ ตั้งแต่ ${formatSatangToThb(minPrice.toString())} ถึง ${formatSatangToThb(maxPrice.toString())}`
                      : `Selling price distribution on current page for ${totalCount} items from ${formatSatangToThb(minPrice.toString())} to ${formatSatangToThb(maxPrice.toString())}`
                  }
                  className="h-full"
                />
              </div>
              <div className="flex justify-between font-mono text-[11px] tabular-nums text-[var(--px-muted)]">
                <span>{isTh ? `ต่ำสุด ${formatSatangToThb(minPrice.toString())}` : `Min ${formatSatangToThb(minPrice.toString())}`}</span>
                <span>{isTh ? `สูงสุด ${formatSatangToThb(maxPrice.toString())}` : `Max ${formatSatangToThb(maxPrice.toString())}`}</span>
              </div>
              <details data-testid="catalog-price-readout" className="mt-1 text-xs">
                <summary className="cursor-pointer rounded-sm text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]">
                  {isTh ? `ดูค่าราคาทุกรายการ (${items.length})` : `View all prices (${items.length})`}
                </summary>
                <div className="mt-2 max-h-48 overflow-auto">
                  <table className="w-full text-left">
                    <caption className="sr-only">
                      {isTh ? "ราคาต่อหน่วยที่แสดงในกราฟการกระจายราคา" : "Unit prices shown in the price distribution chart"}
                    </caption>
                    <thead>
                      <tr className="border-b border-[var(--px-border)] text-[var(--px-muted)]">
                        <th scope="col" className="py-1">{isTh ? "สินค้า" : "Product"}</th>
                        <th scope="col" className="py-1 text-right">{isTh ? "ราคา" : "Price"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((product, index) => (
                        <tr key={product.id} data-testid="catalog-price-readout-row" data-price-satang={product.unitPriceSatang} data-chart-coordinate={priceCoordinates[index]}>
                          <th scope="row" className="py-1 pr-2 font-medium text-[var(--px-text)]">{product.sku} · {product.name}</th>
                          <td className="whitespace-nowrap py-1 text-right font-mono tabular-nums text-[var(--px-revenue-text)]">{formatSatangToThb(product.unitPriceSatang)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </figure>
          </div>

          <figure
            data-testid="catalog-price-cost-scatter"
            className="flex min-w-0 flex-col justify-between rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-4"
          >
            <figcaption className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--px-ink)]">
              <span className="flex items-center gap-2">
                <span className="inline-block size-2.5 rounded-full bg-[var(--px-profit)]" />
                {isTh ? `แผนภาพราคาขาย vs ต้นทุน (n = ${scatterPairs.length})` : `Selling Price vs Unit Cost (n = ${scatterPairs.length})`}
              </span>
              <span className="rounded-full bg-[var(--px-cost)]/15 px-2 py-0.5 font-mono text-[10px] text-[var(--px-cost-text)]">
                {isTh ? "เฉพาะสินค้าที่ทราบต้นทุน" : "Known-cost products only"}
              </span>
            </figcaption>
            {scatterPairs.length === 0 ? (
              <p className="my-8 text-center text-xs text-[var(--px-muted)]">
                {isTh
                  ? "ไม่มีสินค้าที่ทราบต้นทุนในหน้านี้ (ไม่วางสินค้าที่ไม่ทราบต้นทุนไว้ที่ศูนย์)"
                  : "No products with known cost on this page (unknown-cost products are not plotted at zero)"}
              </p>
            ) : (
              <>
                <div data-testid="catalog-price-cost-scatter-plot" data-chart-point-count={scatterPairs.length} className="mt-2 h-60 min-w-0">
                  <LazyEChartSurface
                    option={scatterOption}
                    ariaLabel={
                      isTh
                        ? `แผนภาพกระจายราคาขายเทียบต้นทุน ${scatterPairs.length} รายการที่ทราบต้นทุนในหน้าปัจจุบัน พร้อมเส้นอ้างอิงราคาเท่ากับต้นทุน`
                        : `Selling price vs unit cost scatter plot for ${scatterPairs.length} known-cost items on the current page with price equals cost reference line`
                    }
                    className="h-full"
                  />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  <label htmlFor="catalog-scatter-product" className="font-medium text-[var(--px-text)]">
                    {isTh ? "เลือกสินค้าที่ตรวจสอบ" : "Inspect product"}
                  </label>
                  <select
                    id="catalog-scatter-product"
                    value={activeProduct?.id ?? ""}
                    onChange={(event) => setSelectedId(event.currentTarget.value)}
                    className="min-w-0 flex-1 rounded-md border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] px-2 py-1.5 text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
                  >
                    {scatterPairs.map((pair) => <option key={pair.product.id} value={pair.product.id}>{pair.product.sku} · {pair.product.name}</option>)}
                  </select>
                </div>
                {activePair && (
                  <div data-testid="catalog-scatter-inspector" aria-live="polite" className="mt-2 rounded-lg border border-[var(--px-border)] bg-[var(--px-canvas)] px-3 py-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="min-w-0 truncate font-semibold text-[var(--px-ink)]">{activePair.product.sku} · {activePair.product.name}</p>
                      {activePair.product.category && <span className="rounded-full bg-[var(--px-inventory)]/15 px-2 py-0.5 text-[10px] font-medium text-[var(--px-inventory-text)]">{activePair.product.category}</span>}
                    </div>
                    <p className="mt-1 font-mono text-[11px] tabular-nums text-[var(--px-muted)]">
                      {isTh ? "ราคา" : "Price"} <span className="text-[var(--px-revenue-text)]">{formatSatangToThb(activePair.price.toString())}</span> · {isTh ? "ต้นทุน" : "Cost"} <span className="text-[var(--px-cost-text)]">{formatSatangToThb(activePair.cost.toString())}</span>
                    </p>
                    <p className={`mt-0.5 font-mono text-[11px] font-semibold tabular-nums ${activePair.unitProfit < 0n ? "text-[var(--px-negative-text)]" : activePair.unitProfit === 0n ? "text-[var(--px-muted)]" : "text-[var(--px-profit-text)]"}`}>
                      {isTh ? "กำไรต่อหน่วย" : "Unit profit"}: {formatSatangToThb(activePair.unitProfit.toString())} · {isTh ? "มาร์จินต่อหน่วย" : "Unit margin"}: {activePair.unitMargin ? formatRatioPercent(activePair.unitMargin) : (isTh ? "คำนวณไม่ได้ (ราคาเป็น 0)" : "N/A (price is 0)")}
                    </p>
                  </div>
                )}
                <details data-testid="catalog-scatter-readout" className="mt-2 text-xs">
                  <summary className="cursor-pointer rounded-sm text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]">
                    {isTh ? `ดูค่าทุกรายการที่ทราบต้นทุน (${scatterPairs.length})` : `View all known-cost items (${scatterPairs.length})`}
                  </summary>
                  <div className="mt-2 max-h-56 overflow-auto">
                    <table className="w-full text-left">
                      <caption className="sr-only">
                        {isTh ? "ราคา ต้นทุน กำไร และมาร์จินของจุดในกราฟกระจาย" : "Price, cost, profit, and margin of points in the scatter plot"}
                      </caption>
                      <thead>
                        <tr className="border-b border-[var(--px-border)] text-[var(--px-muted)]">
                          <th scope="col" className="py-1 pr-2">{isTh ? "สินค้า" : "Product"}</th>
                          <th scope="col" className="px-1 py-1 text-right">{isTh ? "ราคา" : "Price"}</th>
                          <th scope="col" className="px-1 py-1 text-right">{isTh ? "ต้นทุน" : "Cost"}</th>
                          <th scope="col" className="px-1 py-1 text-right">{isTh ? "กำไร" : "Profit"}</th>
                          <th scope="col" className="pl-1 py-1 text-right">{isTh ? "มาร์จิน" : "Margin"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scatterPairs.map((pair) => (
                          <tr key={pair.product.id} data-testid="catalog-scatter-readout-row" data-price-satang={pair.product.unitPriceSatang} data-cost-satang={pair.product.unitCostSatang} data-unit-profit-satang={pair.unitProfit.toString()}>
                            <th scope="row" className="py-1 pr-2 font-medium text-[var(--px-text)]">{pair.product.sku} · {pair.product.name}</th>
                            <td className="whitespace-nowrap px-1 py-1 text-right font-mono tabular-nums">{formatSatangToThb(pair.price.toString())}</td>
                            <td className="whitespace-nowrap px-1 py-1 text-right font-mono tabular-nums">{formatSatangToThb(pair.cost.toString())}</td>
                            <td className={`whitespace-nowrap px-1 py-1 text-right font-mono tabular-nums ${pair.unitProfit < 0n ? "text-[var(--px-negative-text)]" : pair.unitProfit === 0n ? "text-[var(--px-muted)]" : "text-[var(--px-profit-text)]"}`}>{formatSatangToThb(pair.unitProfit.toString())}</td>
                            <td className="whitespace-nowrap pl-1 py-1 text-right font-mono tabular-nums">{pair.unitMargin ? formatRatioPercent(pair.unitMargin) : (isTh ? "คำนวณไม่ได้" : "N/A")}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              </>
            )}
          </figure>
        </div>
      )}
    </section>
  );
}
