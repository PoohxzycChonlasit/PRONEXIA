"use client";

import type {
  ProductRecord,
  ProductSortField,
  ProductStatusFilter,
  SortDirection,
} from "@pronexia/contracts";
import { formatSatangToThb } from "../../../lib/format";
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
  const showInitialLoading = items.length === 0 && !catalogError && (loading || !catalogLoaded);

  return (
    <section
      aria-label="รายการสินค้า"
      className="px-settle flex min-w-0 flex-col rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-2.5 shadow-xs"
    >
      <div className="flex flex-wrap items-end gap-1.5 border-b border-[var(--px-border)] pb-2">
        <div className="min-w-[200px] flex-1">
          <DsInput
            id="product-search"
            label="ค้นหา (SKU / ชื่อ / หมวดหมู่)"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="min-h-11 md:min-h-0"
          />
        </div>
        <div>
          <label htmlFor="product-status-filter" className="block text-xs font-medium text-[var(--px-ink)]">
            สถานะ
          </label>
          <select
            id="product-status-filter"
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value as ProductStatusFilter)}
            className="mt-1 min-h-11 rounded-lg border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-xs text-[var(--px-ink)] md:min-h-10"
          >
            <option value="ACTIVE">ใช้งานอยู่ (ACTIVE)</option>
            <option value="ARCHIVED">เก็บถาวร (ARCHIVED)</option>
            <option value="ALL">ทั้งหมด (ALL)</option>
          </select>
        </div>
        <div>
          <label htmlFor="product-sort" className="block text-xs font-medium text-[var(--px-ink)]">
            เรียงตาม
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
            <option value="updatedAt:desc">อัปเดตล่าสุด</option>
            <option value="sku:asc">SKU (A-Z)</option>
            <option value="name:asc">ชื่อสินค้า (A-Z)</option>
            <option value="unitPriceSatang:desc">ราคาขายสูงสุด</option>
          </select>
        </div>
        <div>
          <label htmlFor="product-page-size" className="block text-xs font-medium text-[var(--px-ink)]">
            แสดงต่อหน้า
          </label>
          <select
            id="product-page-size"
            value={String(pageSize)}
            onChange={(e) => onPageSizeChange(Number(e.target.value) as 10 | 20 | 50)}
            className="mt-1 min-h-11 rounded-lg border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-xs text-[var(--px-ink)] md:min-h-10"
          >
            <option value="10">10 รายการ</option>
            <option value="20">20 รายการ</option>
            <option value="50">50 รายการ</option>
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
            <p className="font-medium">โหลดรายการสินค้าไม่สำเร็จ กรุณาลองอีกครั้ง</p>
            <p data-testid="products-load-error-detail" className="break-words text-xs">
              รายละเอียดจากระบบ: {catalogError}
            </p>
            {items.length > 0 && (
              <p className="mt-1 text-xs">กำลังแสดงรายการจากการโหลดครั้งก่อน</p>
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
            ลองโหลดรายการสินค้าอีกครั้ง
          </DsButton>
        </div>
      )}

      {items.length > 0 && (
        <div
          data-testid="products-page-insights"
          className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)]/70 px-3 py-2 text-[11px] text-[var(--px-muted)]"
        >
          <span>
            <strong className="text-[var(--px-ink)]">สรุปหน้าปัจจุบัน (Current Page):</strong>{" "}
            ทราบต้นทุน {items.filter((i) => i.unitCostSatang !== null).length}/{items.length} รายการ
          </span>
          <span className="font-mono tabular-nums text-[var(--px-text)]">
            ช่วงราคาขายต่อชิ้น:{" "}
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
            <span className="sr-only">กำลังโหลดรายการสินค้า...</span>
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
          <p className="py-6 text-sm text-[var(--px-muted)]">ไม่พบรายการสินค้าที่ตรงกับเงื่อนไข</p>
        ) : (
          <>
          {loading && (
            <p role="status" className="mb-2 text-xs text-[var(--px-muted)]">
              กำลังอัปเดตรายการสินค้า...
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
                  className={`min-w-0 rounded-lg border p-2.5 text-xs ${isSelected ? "border-[#d8f67555] bg-[#d8f6750b]" : "border-[var(--px-border)] bg-[var(--px-surface-raised)]/60"}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={`ตรวจสอบสินค้า ${item.name}`}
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
                    <DsBadge tone={item.source === "DEMO" ? "neutral" : "forest"}>{item.source}</DsBadge>
                  </div>
                  <dl className="mt-2 grid grid-cols-2 gap-2 border-t border-[var(--px-border)]/70 pt-2 tabular-nums">
                    <div>
                      <dt className="text-[11px] text-[var(--px-muted)]">ราคาขายต่อชิ้น</dt>
                      <dd className="font-semibold text-[var(--px-ink)]">{formatSatangToThb(item.unitPriceSatang)}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[var(--px-muted)]">ต้นทุนต่อชิ้น</dt>
                      <dd className="font-medium text-[var(--px-text)]">{item.unitCostSatang === null ? <span className="text-[var(--px-unknown-text)]">ไม่ทราบ</span> : formatSatangToThb(item.unitCostSatang)}</dd>
                    </div>
                  </dl>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-[var(--px-border)]/70 pt-2">
                    <DsButton type="button" size="sm" variant="citron" onClick={() => onTransfer(item)} className="min-h-11 min-w-0 flex-1 justify-center md:min-h-7">
                      ส่งไปวิเคราะห์
                    </DsButton>
                    {!item.archivedAt && (
                      <>
                        <DsButton type="button" size="sm" variant="secondary" onClick={() => onEdit(item)} className="min-h-11 px-3 md:min-h-7 md:px-2">
                          แก้ไข
                        </DsButton>
                        <DsButton type="button" size="sm" variant="ghost" onClick={() => onArchive(item)} className="min-h-11 px-3 md:min-h-7 md:px-2">
                          เก็บถาวร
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
                <th className="py-1.5 pr-3 font-medium">ชื่อสินค้า</th>
                <th className="py-1.5 pr-3 font-medium">ราคาขายต่อชิ้น</th>
                <th className="py-1.5 pr-3 font-medium">ต้นทุนต่อชิ้น</th>
                <th className="py-1.5 pr-3 font-medium">ที่มา</th>
                <th className="py-1.5 font-medium">การจัดการ / Decision Lab</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const isSelected = selectedProductId === item.id;
                return (
                <tr
                  key={item.id}
                  data-selected={isSelected ? "true" : "false"}
                  className={`border-b border-[var(--px-border)]/80 transition-colors ${isSelected ? "bg-[#d8f6750b]" : "hover:bg-[var(--px-surface-raised)]/60"}`}
                >
                  <td className="whitespace-nowrap py-1 pr-2.5 font-mono font-semibold text-[var(--px-ink)]">{item.sku}</td>
                  <td className="py-1 pr-2.5">
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={`ตรวจสอบสินค้า ${item.name}`}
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
                      <span className="text-[var(--px-unknown-text)]">ไม่ทราบ</span>
                    ) : (
                      formatSatangToThb(item.unitCostSatang)
                    )}
                  </td>
                  <td className="whitespace-nowrap py-1 pr-2.5">
                    <DsBadge tone={item.source === "DEMO" ? "neutral" : "forest"}>{item.source}</DsBadge>
                    {item.archivedAt && <span className="ml-1 text-[var(--px-negative-text)]">(เก็บถาวร)</span>}
                  </td>
                  <td className="whitespace-nowrap py-1">
                    <div className="flex flex-nowrap items-center gap-1.5">
                      <DsButton type="button" size="sm" variant="citron" onClick={() => onTransfer(item)}>
                        ส่งไปวิเคราะห์
                      </DsButton>
                      {!item.archivedAt && (
                        <DsButton type="button" size="sm" variant="ghost" onClick={() => onArchive(item)}>
                          เก็บถาวร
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
        aria-label="การแบ่งหน้าคลังสินค้า"
        data-testid="products-pagination"
        className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--px-border)] pt-3"
      >
        <span className="font-mono text-xs tabular-nums text-[var(--px-muted)]">
          หน้า {pageNumber} · แสดง {items.length} รายการ
        </span>
        <div className="flex items-center gap-2">
          <DsButton type="button" size="sm" variant="secondary" disabled={!hasPrev || loading} onClick={onPrevPage} className="min-h-11 md:min-h-7">
            ก่อนหน้า
          </DsButton>
          <DsButton type="button" size="sm" variant="secondary" disabled={!hasNext || loading} onClick={onNextPage} className="min-h-11 md:min-h-7">
            ถัดไป
          </DsButton>
        </div>
      </nav>
    </section>
  );
}
