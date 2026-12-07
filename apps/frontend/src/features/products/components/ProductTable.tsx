"use client";

import type {
  ProductRecord,
  ProductSortField,
  ProductStatusFilter,
  SortDirection,
} from "@pronexia/contracts";
import { formatSatangToThb } from "../../../lib/format";
import { useAppLocale } from "../../../lib/app-locale";
import { DsBadge, DsButton, DsInput, DsProductThumbnail, DsSkeleton } from "../../../ui";

type ProductTableProps = {
  items: ProductRecord[];
  loading: boolean;
  catalogLoaded: boolean;
  catalogError: string | null;
  onRetryLoad: () => void;
  pageNumber: number;
  hasPrev: boolean;
  hasNext: boolean;
  pageSize: 10 | 20 | 50;
  search: string;
  statusFilter: ProductStatusFilter;
  sortBy: ProductSortField;
  sortOrder: SortDirection;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: ProductStatusFilter) => void;
  onSortChange: (sortBy: ProductSortField, sortOrder: SortDirection) => void;
  onPageSizeChange: (size: 10 | 20 | 50) => void;
  onEdit: (product: ProductRecord) => void;
  onArchive: (product: ProductRecord) => void;
  onTransfer: (product: ProductRecord) => void;
  selectedProductId?: string | null;
  onSelectProduct?: (productId: string) => void;
  onPrevPage: () => void;
  onNextPage: () => void;
};

export function ProductTable({
  items,
  loading,
  catalogLoaded,
  catalogError,
  onRetryLoad,
  pageNumber,
  hasPrev,
  hasNext,
  pageSize,
  search,
  statusFilter,
  sortBy,
  sortOrder,
  onSearchChange,
  onStatusFilterChange,
  onSortChange,
  onPageSizeChange,
  onEdit,
  onArchive,
  onTransfer,
  selectedProductId,
  onSelectProduct,
  onPrevPage,
  onNextPage,
}: ProductTableProps) {
  const { isTh } = useAppLocale();
  const showInitialLoading = items.length === 0 && !catalogError && (loading || !catalogLoaded);

  return (
    <section
      aria-label={isTh ? "รายการสินค้า" : "Product list"}
      className="px-settle flex min-w-0 flex-col rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-2.5 shadow-xs"
    >
      <div className="flex flex-wrap items-end gap-1.5 border-b border-[var(--px-border)] pb-2">
        <div className="min-w-[200px] flex-1">
          <DsInput
            id="product-search"
            label={isTh ? "ค้นหา (SKU / ชื่อ / หมวดหมู่)" : "Search (SKU / Name / Category)"}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="min-h-11 md:min-h-0"
          />
        </div>
        <div>
          <label htmlFor="product-status-filter" className="block text-xs font-medium text-[var(--px-ink)]">
            {isTh ? "สถานะ" : "Status"}
          </label>
          <select
            id="product-status-filter"
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value as ProductStatusFilter)}
            className="mt-1 min-h-11 rounded-lg border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-xs text-[var(--px-ink)] md:min-h-10"
          >
            <option value="ACTIVE">{isTh ? "ใช้งานอยู่ (ACTIVE)" : "Active (ACTIVE)"}</option>
            <option value="ARCHIVED">{isTh ? "เก็บถาวร (ARCHIVED)" : "Archived (ARCHIVED)"}</option>
            <option value="ALL">{isTh ? "ทั้งหมด (ALL)" : "All (ALL)"}</option>
          </select>
        </div>
        <div>
          <label htmlFor="product-sort" className="block text-xs font-medium text-[var(--px-ink)]">
            {isTh ? "เรียงตาม" : "Sort by"}
          </label>
          <select
            id="product-sort"
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [f, o] = e.target.value.split(":") as [ProductSortField, SortDirection];
              onSortChange(f, o);
            }}
            className="mt-1 min-h-11 rounded-lg border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-xs text-[var(--px-ink)] md:min-h-10"
          >
            <option value="updatedAt:desc">{isTh ? "อัปเดตล่าสุด" : "Recently updated"}</option>
            <option value="sku:asc">SKU (A-Z)</option>
            <option value="name:asc">{isTh ? "ชื่อสินค้า (A-Z)" : "Product name (A-Z)"}</option>
            <option value="unitPriceSatang:desc">{isTh ? "ราคาขายสูงสุด" : "Highest selling price"}</option>
          </select>
        </div>
        <div>
          <label htmlFor="product-page-size" className="block text-xs font-medium text-[var(--px-ink)]">
            {isTh ? "แสดงต่อหน้า" : "Per page"}
          </label>
          <select
            id="product-page-size"
            value={String(pageSize)}
            onChange={(e) => onPageSizeChange(Number(e.target.value) as 10 | 20 | 50)}
            className="mt-1 min-h-11 rounded-lg border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-xs text-[var(--px-ink)] md:min-h-10"
          >
            <option value="10">{isTh ? "10 รายการ" : "10 items"}</option>
            <option value="20">{isTh ? "20 รายการ" : "20 items"}</option>
            <option value="50">{isTh ? "50 รายการ" : "50 items"}</option>
          </select>
        </div>
      </div>

      {catalogError && (
        <div
          data-testid="products-load-error"
          role="alert"
          className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] px-3 py-2 text-sm text-[var(--px-negative-text)]"
        >
          <div className="min-w-0 flex-1">
            <p className="font-medium">
              {isTh ? "โหลดรายการสินค้าไม่สำเร็จ กรุณาลองอีกครั้ง" : "Failed to load products. Please try again."}
            </p>
            <p data-testid="products-load-error-detail" className="break-words text-xs">
              {isTh ? "รายละเอียดจากระบบ:" : "System details:"} {catalogError}
            </p>
            {items.length > 0 && (
              <p className="mt-1 text-xs">
                {isTh ? "กำลังแสดงรายการจากการโหลดครั้งก่อน" : "Showing items from the previous load"}
              </p>
            )}
          </div>
          <DsButton
            type="button"
            variant="secondary"
            size="sm"
            className="min-h-11 md:min-h-7"
            disabled={loading}
            onClick={onRetryLoad}
          >
            {isTh ? "ลองโหลดรายการสินค้าอีกครั้ง" : "Retry loading products"}
          </DsButton>
        </div>
      )}

      {items.length > 0 && (
        <div
          data-testid="products-page-insights"
          className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)]/70 px-3 py-2 text-[11px] text-[var(--px-muted)]"
        >
          <span>
            <strong className="text-[var(--px-ink)]">
              {isTh ? "สรุปหน้าปัจจุบัน (Current Page):" : "Current Page Summary:"}
            </strong>{" "}
            {isTh
              ? `ทราบต้นทุน ${items.filter((i) => i.unitCostSatang !== null).length}/${items.length} รายการ`
              : `Known cost ${items.filter((i) => i.unitCostSatang !== null).length}/${items.length} items`}
          </span>
          <span className="font-mono tabular-nums text-[var(--px-text)]">
            {isTh ? "ช่วงราคาขายต่อชิ้น:" : "Unit selling price range:"}{" "}
            {formatSatangToThb(
              items.reduce((min, i) => (BigInt(i.unitPriceSatang) < BigInt(min) ? i.unitPriceSatang : min), items[0].unitPriceSatang),
            )}{" "}
            –{" "}
            {formatSatangToThb(
              items.reduce((max, i) => (BigInt(i.unitPriceSatang) > BigInt(max) ? i.unitPriceSatang : max), items[0].unitPriceSatang),
            )}
          </span>
        </div>
      )}

      <div className="mt-2.5 min-w-0" data-testid="products-list-region" aria-busy={loading}>
        {showInitialLoading ? (
          <div
            data-testid="products-loading-state"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="py-2"
          >
            <span className="sr-only">{isTh ? "กำลังโหลดรายการสินค้า..." : "Loading products..."}</span>
            <div aria-hidden="true">
              <div className="space-y-2 md:hidden">
                {Array.from({ length: 3 }, (_, index) => (
                  <div
                    key={index}
                    className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)]/60 p-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <DsSkeleton className="size-9 shrink-0 rounded-full" />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <DsSkeleton className="h-3 w-1/3" />
                        <DsSkeleton className="h-4 w-2/3" />
                      </div>
                      <DsSkeleton className="h-5 w-14 shrink-0 rounded-full" />
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[var(--px-border)]/70 pt-2">
                      <div className="space-y-1">
                        <DsSkeleton className="h-3 w-16" />
                        <DsSkeleton className="h-4 w-24" />
                      </div>
                      <div className="space-y-1">
                        <DsSkeleton className="h-3 w-16" />
                        <DsSkeleton className="h-4 w-24" />
                      </div>
                    </div>
                    <div className="mt-2 flex gap-1.5 border-t border-[var(--px-border)]/70 pt-2">
                      <DsSkeleton className="h-11 min-w-0 flex-1" />
                      <DsSkeleton className="h-11 w-16" />
                      <DsSkeleton className="h-11 w-20" />
                    </div>
                  </div>
                ))}
              </div>
              <div className="hidden overflow-hidden rounded-lg border border-[var(--px-border)] md:block">
                <div className="min-w-[640px]">
                  {Array.from({ length: 4 }, (_, rowIndex) => (
                    <div
                      key={rowIndex}
                      className="grid grid-cols-6 items-center gap-3 border-b border-[var(--px-border)] px-2 py-2.5"
                    >
                      <DsSkeleton className="h-3 w-14" />
                      <DsSkeleton className="h-4 w-3/4" />
                      <DsSkeleton className="h-4 w-20" />
                      <DsSkeleton className="h-4 w-16" />
                      <DsSkeleton className="h-5 w-12 rounded-full" />
                      <DsSkeleton className="h-7 w-24" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : catalogError && items.length === 0 ? null : items.length === 0 ? (
          <p className="py-6 text-sm text-[var(--px-muted)]">
            {isTh ? "ไม่พบรายการสินค้าที่ตรงกับเงื่อนไข" : "No matching products found"}
          </p>
        ) : (
          <>
          {loading && (
            <p role="status" className="mb-2 text-xs text-[var(--px-muted)]">
              {isTh ? "กำลังอัปเดตรายการสินค้า..." : "Updating products..."}
            </p>
          )}
          {/* Mobile responsive product cards (zero horizontal scroll) */}
          <div className="space-y-2 md:hidden">
            {items.map((item) => {
              const isSelected = selectedProductId === item.id;
              return (
                <article
                  key={item.id}
                  data-selected={isSelected ? "true" : "false"}
                  className={`min-w-0 rounded-lg border p-2.5 text-xs ${isSelected ? "border-[var(--px-active-border)] bg-[var(--px-active-surface)]" : "border-[var(--px-border)] bg-[var(--px-surface-raised)]/60"}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={isTh ? `ตรวจสอบสินค้า ${item.name}` : `Inspect product ${item.name}`}
                      onClick={() => onSelectProduct?.(item.id)}
                      className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)] md:min-h-0"
                    >
                      <DsProductThumbnail sku={item.sku} name={item.name} category={item.category} />
                      <div className="min-w-0">
                        <div className="font-mono text-[11px] font-semibold text-[var(--px-muted)]">{item.sku}</div>
                        <div className="truncate font-semibold text-[var(--px-ink)]">{item.name}</div>
                        {item.category && <div className="truncate text-[11px] text-[var(--px-muted)]">{item.category}</div>}
                      </div>
                    </button>
                    <DsBadge tone="neutral">{item.source}</DsBadge>
                  </div>
                  <dl className="mt-2 grid grid-cols-2 gap-2 border-t border-[var(--px-border)]/70 pt-2 tabular-nums">
                    <div>
                      <dt className="text-[11px] text-[var(--px-muted)]">{isTh ? "ราคาขายต่อชิ้น" : "Unit Price"}</dt>
                      <dd className="font-semibold text-[var(--px-ink)]">{formatSatangToThb(item.unitPriceSatang)}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[var(--px-muted)]">{isTh ? "ต้นทุนต่อชิ้น" : "Unit Cost"}</dt>
                      <dd className="font-medium text-[var(--px-text)]">{item.unitCostSatang === null ? <span className="text-[var(--px-unknown-text)]">{isTh ? "ไม่ทราบ" : "Unknown"}</span> : formatSatangToThb(item.unitCostSatang)}</dd>
                    </div>
                  </dl>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-[var(--px-border)]/70 pt-2">
                    <DsButton type="button" size="sm" variant="primary" onClick={() => onTransfer(item)} className="min-h-11 min-w-0 flex-1 justify-center md:min-h-7">
                      {isTh ? "ส่งไปวิเคราะห์" : "Analyze"}
                    </DsButton>
                    {!item.archivedAt && (
                      <>
                        <DsButton type="button" size="sm" variant="secondary" onClick={() => onEdit(item)} className="min-h-11 px-3 md:min-h-7 md:px-2">
                          {isTh ? "แก้ไข" : "Edit"}
                        </DsButton>
                        <DsButton type="button" size="sm" variant="ghost" onClick={() => onArchive(item)} className="min-h-11 px-3 md:min-h-7 md:px-2">
                          {isTh ? "เก็บถาวร" : "Archive"}
                        </DsButton>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop compact table */}
          <div className="hidden overflow-x-auto md:block" tabIndex={0}>
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--px-border)] text-[var(--px-muted)]">
                <th className="py-1.5 pr-3 font-medium">SKU</th>
                <th className="py-1.5 pr-3 font-medium">{isTh ? "ชื่อสินค้า" : "Product Name"}</th>
                <th className="py-1.5 pr-3 font-medium">{isTh ? "ราคาขายต่อชิ้น" : "Unit Price"}</th>
                <th className="py-1.5 pr-3 font-medium">{isTh ? "ต้นทุนต่อชิ้น" : "Unit Cost"}</th>
                <th className="py-1.5 pr-3 font-medium">{isTh ? "ที่มา" : "Source"}</th>
                <th className="py-1.5 font-medium">{isTh ? "การจัดการ / Decision Lab" : "Actions / Decision Lab"}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const isSelected = selectedProductId === item.id;
                return (
                <tr
                  key={item.id}
                  data-selected={isSelected ? "true" : "false"}
                  className={`border-b border-[var(--px-border)]/80 transition-colors ${isSelected ? "bg-[var(--px-active-surface)]" : "hover:bg-[var(--px-surface-raised)]/60"}`}
                >
                  <td className="whitespace-nowrap py-1 pr-2.5 font-mono font-semibold text-[var(--px-ink)]">{item.sku}</td>
                  <td className="py-1 pr-2.5">
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={isTh ? `ตรวจสอบสินค้า ${item.name}` : `Inspect product ${item.name}`}
                      onClick={() => onSelectProduct?.(item.id)}
                      className="flex w-full items-center gap-2 rounded text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]"
                    >
                      <DsProductThumbnail sku={item.sku} name={item.name} category={item.category} />
                      <div className="min-w-0">
                        <div className="font-medium text-[var(--px-ink)] underline-offset-2 hover:underline">{item.name}</div>
                        {item.category && <div className="text-[11px] text-[var(--px-muted)]">{item.category}</div>}
                      </div>
                    </button>
                  </td>
                  <td className="px-metric-num whitespace-nowrap py-1 pr-2.5 font-medium tabular-nums text-[var(--px-ink)]">
                    {formatSatangToThb(item.unitPriceSatang)}
                  </td>
                  <td className="px-metric-num whitespace-nowrap py-1 pr-2.5 tabular-nums text-[var(--px-text)]">
                    {item.unitCostSatang === null ? (
                      <span className="text-[var(--px-unknown-text)]">{isTh ? "ไม่ทราบ" : "Unknown"}</span>
                    ) : (
                      formatSatangToThb(item.unitCostSatang)
                    )}
                  </td>
                  <td className="whitespace-nowrap py-1 pr-2.5">
                    <DsBadge tone="neutral">{item.source}</DsBadge>
                    {item.archivedAt && <span className="ml-1 text-[var(--px-negative-text)]">{isTh ? "(เก็บถาวร)" : "(Archived)"}</span>}
                  </td>
                  <td className="whitespace-nowrap py-1">
                    <div className="flex flex-nowrap items-center gap-1.5">
                      <DsButton type="button" size="sm" variant="primary" onClick={() => onTransfer(item)}>
                        {isTh ? "ส่งไปวิเคราะห์" : "Analyze"}
                      </DsButton>
                      {!item.archivedAt && (
                        <DsButton type="button" size="sm" variant="ghost" onClick={() => onArchive(item)}>
                          {isTh ? "เก็บถาวร" : "Archive"}
                        </DsButton>
                      )}
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
          </div>
          </>
        )}
      </div>

      <nav
        aria-label={isTh ? "การแบ่งหน้าคลังสินค้า" : "Product catalog pagination"}
        data-testid="products-pagination"
        className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--px-border)] pt-3"
      >
        <span className="font-mono text-xs tabular-nums text-[var(--px-muted)]">
          {isTh ? `หน้า ${pageNumber} · แสดง ${items.length} รายการ` : `Page ${pageNumber} · Showing ${items.length} items`}
        </span>
        <div className="flex items-center gap-2">
          <DsButton type="button" size="sm" variant="secondary" disabled={!hasPrev || loading} onClick={onPrevPage} className="min-h-11 md:min-h-7">
            {isTh ? "ก่อนหน้า" : "Previous"}
          </DsButton>
          <DsButton type="button" size="sm" variant="secondary" disabled={!hasNext || loading} onClick={onNextPage} className="min-h-11 md:min-h-7">
            {isTh ? "ถัดไป" : "Next"}
          </DsButton>
        </div>
      </nav>
    </section>
  );
}
