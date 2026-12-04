"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type {
  ProductListResponse,
  ProductRecord,
  ProductSortField,
  ProductStatusFilter,
  SortDirection,
} from "@pronexia/contracts";
import { formatSatangInput, parseThbToSatangString } from "../../../lib/format";
import { useDraftTransfer } from "../../../components/DraftTransfer";
import { DsButton, DsNotice } from "../../../components/ds/primitives";
import { DsDialog } from "../../../ui";
import { buildProductTransferInput, type ProductTransferMode } from "../model/product-transfer";
import { ProductForm } from "./ProductForm";
import { ProductTable } from "./ProductTable";
import { CatalogAnalyticsPanel } from "./CatalogAnalyticsPanel";
import { PRODUCT_TRANSFER_MODES } from "../model/product-transfer";
import { formatSatangToThb } from "../../../lib/format";

export function ProductsPageClient() {
  const router = useRouter();
  const { transferInput, draftDirty, pendingSave } = useDraftTransfer();

  const [items, setItems] = useState<ProductRecord[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [cursorStack, setCursorStack] = useState<Array<string | null>>([null]);
  const [pageSize, setPageSize] = useState<10 | 20 | 50>(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uncertainOutcome, setUncertainOutcome] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProductStatusFilter>("ACTIVE");
  const [sortBy, setSortBy] = useState<ProductSortField>("updatedAt");
  const [sortOrder, setSortOrder] = useState<SortDirection>("desc");

  const [editorOpen, setEditorOpen] = useState(false);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRecord | null>(null);
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [priceThb, setPriceThb] = useState("");
  const [costThb, setCostThb] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [archiveTarget, setArchiveTarget] = useState<ProductRecord | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [transferModes, setTransferModes] = useState<Record<string, ProductTransferMode>>({});
  const [pendingTransfer, setPendingTransfer] = useState<{
    product: ProductRecord;
    mode: ProductTransferMode;
  } | null>(null);

  const requestSeq = useRef(0);
  const pendingCreateIdRef = useRef<string | null>(null);

  const loadProducts = useCallback(
    async (
      cursor: string | null = null,
      transition: "reset" | "next" | "prev" = "reset",
    ) => {
      const seq = ++requestSeq.current;
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          status: statusFilter,
          sortBy,
          sortOrder,
          limit: String(pageSize),
        });
        if (search.trim()) params.set("search", search.trim());
        if (cursor) params.set("cursor", cursor);
        const res = await fetch(`/api/v1/products?${params}`, { cache: "no-store" });
        const json = await res.json();
        if (seq !== requestSeq.current) return;
        if (!res.ok) {
          setError(json?.error?.message ?? "ไม่สามารถโหลดรายการสินค้าได้");
          return;
        }
        const data = json as ProductListResponse;
        setItems(data.items);
        setNextCursor(data.nextCursor);
        if (transition === "reset") {
          setCursorStack([null]);
        } else if (transition === "next") {
          setCursorStack((prev) => [...prev, cursor]);
        } else if (transition === "prev") {
          setCursorStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : [null]));
        }
        setUncertainOutcome(false);
      } catch {
        if (seq === requestSeq.current) setError("ไม่สามารถเชื่อมต่อคลังสินค้าได้");
      } finally {
        if (seq === requestSeq.current) setLoading(false);
      }
    },
    [search, statusFilter, sortBy, sortOrder, pageSize],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadProducts(null, "reset");
    }, 0);
    return () => clearTimeout(timer);
  }, [loadProducts]);

  function resetForm() {
    pendingCreateIdRef.current = null;
    setEditing(null);
    setEditorOpen(false);
    setSku("");
    setName("");
    setCategory("");
    setPriceThb("");
    setCostThb("");
  }

  function openCreate() {
    if (editing) {
      resetForm();
    }
    setError(null);
    setUncertainOutcome(false);
    setStatusMessage(null);
    setEditorOpen(true);
  }

  function startEdit(product: ProductRecord) {
    pendingCreateIdRef.current = null;
    setEditing(product);
    setEditorOpen(true);
    setSku(product.sku);
    setName(product.name);
    setCategory(product.category ?? "");
    setPriceThb(formatSatangInput(product.unitPriceSatang));
    setCostThb(product.unitCostSatang === null ? "" : formatSatangInput(product.unitCostSatang));
    setError(null);
    setUncertainOutcome(false);
    setStatusMessage(null);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    const parsedPrice = parseThbToSatangString(priceThb);
    if (!parsedPrice) {
      setError("กรุณากรอกราคาขายเป็นจำนวนเงินที่ไม่ติดลบ");
      return;
    }
    let parsedCost: string | null = null;
    if (costThb.trim() !== "") {
      parsedCost = parseThbToSatangString(costThb);
      if (!parsedCost) {
        setError("กรุณากรอกต้นทุนเป็นจำนวนเงินที่ไม่ติดลบ หรือเว้นว่างหากไม่ทราบ");
        return;
      }
    }

    setSubmitting(true);
    setError(null);
    setUncertainOutcome(false);
    setStatusMessage(null);
    try {
      if (editing) {
        const res = await fetch(`/api/v1/products/${editing.id}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            expectedRevision: editing.revision,
            name: name.trim(),
            category: category.trim() || null,
            unitPriceSatang: parsedPrice,
            unitCostSatang: parsedCost,
          }),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) {
          if (res.status >= 500 || res.status === 408) setUncertainOutcome(true);
          setError(json?.error?.message ?? "แก้ไขสินค้าไม่สำเร็จ");
          return;
        }
        setStatusMessage(`อัปเดตสินค้า ${editing.sku} สำเร็จ (revision ${(json as ProductRecord).revision})`);
      } else {
        const id = pendingCreateIdRef.current ?? crypto.randomUUID();
        pendingCreateIdRef.current = id;
        const res = await fetch("/api/v1/products", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            id,
            sku: sku.trim(),
            name: name.trim(),
            category: category.trim() || null,
            unitPriceSatang: parsedPrice,
            unitCostSatang: parsedCost,
          }),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) {
          if (res.status >= 500 || res.status === 408) setUncertainOutcome(true);
          setError(json?.error?.message ?? "สร้างสินค้าไม่สำเร็จ");
          return;
        }
        setStatusMessage(`เพิ่มสินค้า ${(json as ProductRecord).sku} สำเร็จ`);
      }
      resetForm();
      await loadProducts();
    } catch {
      setUncertainOutcome(true);
      setError("ไม่สามารถยืนยันผลการบันทึกได้ กรุณากดตรวจสอบสถานะจริงก่อนดำเนินการต่อ");
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmArchive() {
    if (!archiveTarget || submitting) return;
    setSubmitting(true);
    setError(null);
    setUncertainOutcome(false);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/v1/products/${archiveTarget.id}`, {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ expectedRevision: archiveTarget.revision }),
      });
      if (!res.ok) {
        if (res.status >= 500 || res.status === 408) setUncertainOutcome(true);
        const json = await res.json().catch(() => null);
        setError(json?.error?.message ?? "เก็บถาวรสินค้าไม่สำเร็จ");
        return;
      }
      setStatusMessage(`เก็บถาวรสินค้า ${archiveTarget.sku} แล้ว`);
      if (editing?.id === archiveTarget.id) resetForm();
      setArchiveTarget(null);
      await loadProducts();
    } catch {
      setUncertainOutcome(true);
      setError("ไม่สามารถยืนยันการเก็บถาวรได้ กรุณากดตรวจสอบสถานะจริง");
    } finally {
      setSubmitting(false);
    }
  }

  function requestTransfer(product: ProductRecord) {
    if (pendingSave) {
      setError("กำลังบันทึกผลวิเคราะห์อยู่ กรุณารอให้เสร็จก่อนส่งข้อมูลสินค้า");
      return;
    }
    const mode = transferModes[product.id] ?? "ANALYSIS";
    if (draftDirty) {
      setPendingTransfer({ product, mode });
      return;
    }
    transferInput(buildProductTransferInput(product, mode));
    router.push("/decision-lab");
  }

  return (
    <div className="space-y-3">
      {error && (
        <div className="space-y-2">
          <DsNotice tone="danger">{error}</DsNotice>
          {uncertainOutcome && (
            <DsButton type="button" variant="secondary" onClick={() => void loadProducts()}>
              ตรวจสอบสถานะจริงจากคลังสินค้า
            </DsButton>
          )}
        </div>
      )}
      {statusMessage && <DsNotice tone="success">{statusMessage}</DsNotice>}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[var(--px-muted)] sm:text-[13px]">
          คลังสินค้าหลัก · เลือกสินค้าเพื่อส่งเข้า Decision Lab หรือจัดการราคาและต้นทุน
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <DsButton
            type="button"
            variant="secondary"
            size="sm"
            data-testid="products-analytics-toggle"
            aria-expanded={analyticsOpen}
            onClick={() => setAnalyticsOpen((open) => !open)}
          >
            {analyticsOpen ? "ซ่อน Catalog Analytics" : "Catalog Analytics (หน้าปัจจุบัน)"}
          </DsButton>
          <DsButton type="button" variant="citron" size="sm" onClick={openCreate}>
            เพิ่มสินค้าใหม่
          </DsButton>
        </div>
      </div>

      {analyticsOpen && (
        <CatalogAnalyticsPanel
          items={items}
          pageNumber={cursorStack.length}
          search={search}
          statusFilter={statusFilter}
        />
      )}

      <div className="grid min-w-0 items-start gap-2.5 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          <ProductTable
            items={items}
            loading={loading}
            pageNumber={cursorStack.length}
            hasPrev={cursorStack.length > 1}
            hasNext={Boolean(nextCursor)}
            pageSize={pageSize}
            search={search}
            statusFilter={statusFilter}
            sortBy={sortBy}
            sortOrder={sortOrder}
            transferModes={transferModes}
            onSearchChange={setSearch}
            onStatusFilterChange={setStatusFilter}
            onSortChange={(f, o) => {
              setSortBy(f);
              setSortOrder(o);
            }}
            onPageSizeChange={setPageSize}
            onTransferModeChange={(productId, mode) =>
              setTransferModes((prev) => ({ ...prev, [productId]: mode }))
            }
            onEdit={startEdit}
            onArchive={setArchiveTarget}
            onTransfer={requestTransfer}
            selectedProductId={(items.find((i) => i.id === selectedProductId) ?? items[0])?.id ?? null}
            onSelectProduct={setSelectedProductId}
            onPrevPage={() => {
              if (cursorStack.length > 1 && !loading) {
                void loadProducts(cursorStack[cursorStack.length - 2] ?? null, "prev");
              }
            }}
            onNextPage={() => {
              if (nextCursor && !loading) {
                void loadProducts(nextCursor, "next");
              }
            }}
          />
        </div>

        <aside
          aria-label="ตรวจสอบรายละเอียดสินค้า"
          data-testid="product-inspector"
          className="min-w-0 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface)] p-4 [@media(min-width:1280px)_and_(min-height:680px)]:sticky [@media(min-width:1280px)_and_(min-height:680px)]:top-4"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--px-forest)]">PRODUCT INSPECTOR</p>
          <h2 className="mt-0.5 text-sm font-semibold text-[var(--px-ink)]">รายละเอียดสินค้าที่เลือก</h2>
          {items.length === 0 ? (
            <p className="mt-3 text-xs leading-5 text-[var(--px-muted)]">ยังไม่มีสินค้าที่ตรงเงื่อนไขในหน้านี้</p>
          ) : (
            (() => {
              const activeProduct = items.find((i) => i.id === selectedProductId) ?? items[0]!;
              return (
                <div className="mt-3 space-y-3" data-selected-product-id={activeProduct.id}>
                  <div className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-3">
                    <p data-testid="inspector-product-sku" className="font-mono text-[11px] text-[var(--px-muted)]">{activeProduct.sku}</p>
                    <p data-testid="inspector-product-name" className="mt-0.5 text-sm font-semibold text-[var(--px-ink)]">{activeProduct.name}</p>
                    <p className="mt-0.5 text-xs text-[var(--px-muted)]">{activeProduct.category}</p>
                  </div>
                  <dl className="divide-y divide-[var(--px-border)] text-xs">
                    <div className="flex items-center justify-between py-2">
                      <dt className="text-[var(--px-muted)]">ราคาขาย</dt>
                      <dd className="font-mono font-semibold tabular-nums text-[var(--px-ink)]">
                        {formatSatangToThb(activeProduct.unitPriceSatang)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <dt className="text-[var(--px-muted)]">ต้นทุนต่อชิ้น</dt>
                      <dd className="font-mono font-semibold tabular-nums text-[var(--px-ink)]">
                        {activeProduct.unitCostSatang === null ? "ไม่ทราบ" : formatSatangToThb(activeProduct.unitCostSatang)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <dt className="text-[var(--px-muted)]">สถานะ</dt>
                      <dd className="font-medium text-[var(--px-ink)]">
                        {activeProduct.archivedAt ? "เก็บถาวร" : "ใช้งาน"}
                      </dd>
                    </div>
                  </dl>
                  <div className="flex flex-col gap-2 pt-1">
                    <label className="text-[11px] text-[var(--px-muted)]">
                      โหมดที่ส่งไป Decision Lab
                      <select
                        aria-label={`เลือกโหมดสำหรับ ${activeProduct.sku}`}
                        value={transferModes[activeProduct.id] ?? "ANALYSIS"}
                        onChange={(e) => setTransferModes((prev) => ({ ...prev, [activeProduct.id]: e.target.value as ProductTransferMode }))}
                        className="mt-1 min-h-9 w-full rounded-lg border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-xs text-[var(--px-ink)]"
                      >
                        {PRODUCT_TRANSFER_MODES.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <DsButton
                      type="button"
                      variant="citron"
                      size="sm"
                      onClick={() => requestTransfer(activeProduct)}
                      className="w-full justify-center"
                    >
                      ส่งไปวิเคราะห์ใน Decision Lab
                    </DsButton>
                    {!activeProduct.archivedAt && (
                      <div className="grid grid-cols-2 gap-2">
                        <DsButton
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => startEdit(activeProduct)}
                          className="w-full justify-center"
                        >
                          แก้ไขสินค้านี้
                        </DsButton>
                        <DsButton
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setArchiveTarget(activeProduct)}
                          className="w-full justify-center"
                        >
                          เก็บถาวร
                        </DsButton>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()
          )}
        </aside>
      </div>

      <DsDialog
        open={editorOpen}
        ariaLabel={editing ? `แก้ไขสินค้า ${editing.sku}` : "เพิ่มสินค้าใหม่"}
        maxWidthClass="max-w-lg"
        onClose={() => {
          if (!submitting) resetForm();
        }}
      >
        <ProductForm
          editing={editing}
          sku={sku}
          name={name}
          category={category}
          priceThb={priceThb}
          costThb={costThb}
          submitting={submitting}
          onSkuChange={setSku}
          onNameChange={setName}
          onCategoryChange={setCategory}
          onPriceChange={setPriceThb}
          onCostChange={setCostThb}
          onCancelEdit={resetForm}
          onSubmit={onSubmit}
        />
      </DsDialog>

      <DsDialog
        open={Boolean(archiveTarget)}
        ariaLabel="ยืนยันเก็บถาวรสินค้า"
        onClose={() => {
          if (!submitting) setArchiveTarget(null);
        }}
      >
        {archiveTarget && (
          <div className="rounded-2xl border border-[var(--px-border)] bg-[var(--px-surface)] p-5 shadow-xl">
            <h3 className="text-base font-semibold text-[var(--px-ink)]">
              เก็บถาวรสินค้า {archiveTarget.sku} หรือไม่
            </h3>
            <p className="mt-2 text-sm text-[var(--px-muted)]">
              การเก็บถาวรจะปิดการใช้งานสินค้านี้ในรายการปกติ แต่รายงานที่บันทึกไว้เดิมจะยังคงอยู่ครบถ้วน
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <DsButton type="button" variant="secondary" onClick={() => setArchiveTarget(null)}>
                ยกเลิก
              </DsButton>
              <DsButton type="button" onClick={() => void confirmArchive()}>
                ยืนยันเก็บถาวร
              </DsButton>
            </div>
          </div>
        )}
      </DsDialog>

      <DsDialog
        open={Boolean(pendingTransfer)}
        ariaLabel="แทนที่แบบร่างปัจจุบันหรือไม่"
        onClose={() => setPendingTransfer(null)}
      >
        {pendingTransfer && (
          <div className="rounded-2xl border border-[var(--px-border)] bg-[var(--px-surface)] p-5 shadow-xl">
            <h3 className="text-base font-semibold text-[var(--px-ink)]">แทนที่แบบร่างปัจจุบันหรือไม่</h3>
            <p className="mt-2 text-sm text-[var(--px-muted)]">
              คุณมีข้อมูลที่แก้ไขค้างอยู่ใน Decision Lab การส่งสินค้า {pendingTransfer.product.sku} จะแทนที่แบบร่างเดิม
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <DsButton type="button" variant="secondary" onClick={() => setPendingTransfer(null)}>
                ยกเลิก
              </DsButton>
              <DsButton
                type="button"
                onClick={() => {
                  transferInput(buildProductTransferInput(pendingTransfer.product, pendingTransfer.mode));
                  setPendingTransfer(null);
                  router.push("/decision-lab");
                }}
              >
                แทนที่แบบร่าง
              </DsButton>
            </div>
          </div>
        )}
      </DsDialog>
    </div>
  );
}
