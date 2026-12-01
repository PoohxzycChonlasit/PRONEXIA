"use client";

import type {
  ProductRecord,
  ProductSortField,
  ProductStatusFilter,
  SortDirection,
} from "@pronexia/contracts";
import { formatSatangToThb } from "../../../lib/format";
import { DsBadge, DsButton, DsInput, DsProductThumbnail } from "../../../ui";
import { PRODUCT_TRANSFER_MODES, type ProductTransferMode } from "../model/product-transfer";

type ProductTableProps = {
  items: ProductRecord[];
  loading: boolean;
  nextCursor: string | null;
  search: string;
  statusFilter: ProductStatusFilter;
  sortBy: ProductSortField;
  sortOrder: SortDirection;
  transferModes: Record<string, ProductTransferMode>;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: ProductStatusFilter) => void;
  onSortChange: (sortBy: ProductSortField, sortOrder: SortDirection) => void;
  onTransferModeChange: (productId: string, mode: ProductTransferMode) => void;
  onEdit: (product: ProductRecord) => void;
  onArchive: (product: ProductRecord) => void;
  onTransfer: (product: ProductRecord) => void;
  onLoadMore: () => void;
};

export function ProductTable({
  items,
  loading,
  nextCursor,
  search,
  statusFilter,
  sortBy,
  sortOrder,
  transferModes,
  onSearchChange,
  onStatusFilterChange,
  onSortChange,
  onTransferModeChange,
  onEdit,
  onArchive,
  onTransfer,
  onLoadMore,
}: ProductTableProps) {
  return (
    <section
      aria-label="รายการสินค้า"
      className="px-settle min-w-0 rounded-2xl border border-[var(--px-border)] bg-[var(--px-surface)] p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-end gap-3 border-b border-[var(--px-border)] pb-4">
        <div className="min-w-[200px] flex-1">
          <DsInput
            id="product-search"
            label="ค้นหา (SKU / ชื่อ / หมวดหมู่)"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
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
            className="mt-1 min-h-10 rounded-lg border border-[var(--px-control-border)] bg-[var(--px-surface)] px-3 py-2 text-sm text-[var(--px-ink)]"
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
            className="mt-1 min-h-10 rounded-lg border border-[var(--px-control-border)] bg-[var(--px-surface)] px-3 py-2 text-sm text-[var(--px-ink)]"
          >
            <option value="updatedAt:desc">อัปเดตล่าสุด</option>
            <option value="sku:asc">SKU (A-Z)</option>
            <option value="name:asc">ชื่อสินค้า (A-Z)</option>
            <option value="unitPriceSatang:desc">ราคาขายสูงสุด</option>
          </select>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto" tabIndex={0}>
        {loading && items.length === 0 ? (
          <p className="py-8 text-sm text-[var(--px-muted)]">กำลังโหลดรายการสินค้า...</p>
        ) : items.length === 0 ? (
          <p className="py-8 text-sm text-[var(--px-muted)]">ไม่พบรายการสินค้าที่ตรงกับเงื่อนไข</p>
        ) : (
          <table className="w-full min-w-[740px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--px-border)] text-[var(--px-muted)]">
                <th className="py-2.5 pr-3 font-medium">SKU</th>
                <th className="py-2.5 pr-3 font-medium">ชื่อสินค้า</th>
                <th className="py-2.5 pr-3 font-medium">ราคาขาย</th>
                <th className="py-2.5 pr-3 font-medium">ต้นทุน</th>
                <th className="py-2.5 pr-3 font-medium">ที่มา</th>
                <th className="py-2.5 font-medium">การจัดการ / Decision Lab</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-[var(--px-border)] transition-colors hover:bg-[var(--px-canvas)]/60"
                >
                  <td className="py-3 pr-3 font-mono font-semibold text-[var(--px-ink)]">{item.sku}</td>
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-2.5">
                      <DsProductThumbnail sku={item.sku} name={item.name} category={item.category} />
                      <div className="min-w-0">
                        <div className="font-medium text-[var(--px-ink)]">{item.name}</div>
                        {item.category && <div className="text-[var(--px-muted)]">{item.category}</div>}
                      </div>
                    </div>
                  </td>
                  <td className="px-metric-num py-3 pr-3 font-medium text-[var(--px-ink)]">
                    {formatSatangToThb(item.unitPriceSatang)}
                  </td>
                  <td className="px-metric-num py-3 pr-3 text-[var(--px-text)]">
                    {item.unitCostSatang === null ? (
                      <span className="text-[var(--px-unknown-text)]">ไม่ทราบ</span>
                    ) : (
                      formatSatangToThb(item.unitCostSatang)
                    )}
                  </td>
                  <td className="py-3 pr-3">
                    <DsBadge tone={item.source === "DEMO" ? "neutral" : "forest"}>{item.source}</DsBadge>
                    {item.archivedAt && <span className="ml-1 text-[var(--px-negative-text)]">(เก็บถาวร)</span>}
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {!item.archivedAt && (
                        <>
                          <DsButton type="button" variant="secondary" onClick={() => onEdit(item)}>
                            แก้ไข
                          </DsButton>
                          <DsButton type="button" variant="secondary" onClick={() => onArchive(item)}>
                            เก็บถาวร
                          </DsButton>
                        </>
                      )}
                      <select
                        aria-label={`เลือกโหมดสำหรับ ${item.sku}`}
                        value={transferModes[item.id] ?? "ANALYSIS"}
                        onChange={(e) => onTransferModeChange(item.id, e.target.value as ProductTransferMode)}
                        className="min-h-8 rounded border border-[var(--px-control-border)] bg-[var(--px-surface)] px-2 py-1 text-xs text-[var(--px-ink)]"
                      >
                        {PRODUCT_TRANSFER_MODES.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                      <DsButton type="button" onClick={() => onTransfer(item)}>
                        ส่งไปวิเคราะห์
                      </DsButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {nextCursor && (
        <div className="mt-4">
          <DsButton type="button" variant="secondary" disabled={loading} onClick={onLoadMore}>
            โหลดเพิ่มเติม
          </DsButton>
        </div>
      )}
    </section>
  );
}
