"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ProductListResponseSchema,
  type ProductListResponse,
  type ProductRecord,
  type ProductSortField,
  type ProductStatusFilter,
  type SortDirection,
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
import { useAppLocale } from "../../../lib/app-locale";

const TRANSFER_MODE_EN_LABELS: Record<ProductTransferMode, string> = {
  ANALYSIS: "Financial Analysis",
  COMPARISON: "Scenario Comparison",
  FEASIBILITY: "Goal Feasibility",
  INVERSE_PRICING: "Inverse Pricing",
  SENSITIVITY: "Sensitivity Analysis",
};

export function ProductsPageClient() {
  const { isTh } = useAppLocale();
  const router = useRouter();
  const { transferInput, draftDirty, pendingSave } = useDraftTransfer();

  const [items, setItems] = useState<ProductRecord[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [cursorStack, setCursorStack] = useState<Array<string | null>>([null]);
  const [pageSize, setPageSize] = useState<10 | 20 | 50>(10);
  const [loading, setLoading] = useState(true);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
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
  const failedCatalogRequestRef = useRef<{
    cursor: string | null;
    transition: "reset" | "next" | "prev";
  } | null>(null);

  const loadProducts = useCallback(
    async (
      cursor: string | null = null,
      transition: "reset" | "next" | "prev" = "reset",
    ) => {
      const seq = ++requestSeq.current;
      setLoading(true);
      setCatalogError(null);
      failedCatalogRequestRef.current = null;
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
          setCatalogError(json?.error?.message ?? (isTh ? "ไม่สามารถโหลดรายการสินค้าได้" : "Failed to load products"));
          failedCatalogRequestRef.current = { cursor, transition };
          return;
        }
        const parsed = ProductListResponseSchema.safeParse(json);
        if (!parsed.success) {
          setCatalogError(isTh ? "รูปแบบข้อมูลรายการสินค้าจากคลังไม่ถูกต้อง" : "Invalid product catalog response format");
          failedCatalogRequestRef.current = { cursor, transition };
          return;
        }
        const data: ProductListResponse = parsed.data;
        setItems(data.items);
        setNextCursor(data.nextCursor);
        setCatalogLoaded(true);
        setError(null);
        failedCatalogRequestRef.current = null;
        if (transition === "reset") {
          setCursorStack([null]);
        } else if (transition === "next") {
          setCursorStack((prev) => [...prev, cursor]);
        } else if (transition === "prev") {
          setCursorStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : [null]));
        }
        setUncertainOutcome(false);
      } catch {
        if (seq === requestSeq.current) {
          setCatalogError(isTh ? "ไม่สามารถเชื่อมต่อคลังสินค้าได้" : "Unable to connect to the product catalog");
          failedCatalogRequestRef.current = { cursor, transition };
        }
      } finally {
        if (seq === requestSeq.current) setLoading(false);
      }
    },
    [search, statusFilter, sortBy, sortOrder, pageSize, isTh],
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
      setError(isTh ? "กรุณากรอกราคาขายเป็นจำนวนเงินที่ไม่ติดลบ" : "Please enter a non-negative selling price");
      return;
    }
    let parsedCost: string | null = null;
    if (costThb.trim() !== "") {
      parsedCost = parseThbToSatangString(costThb);
      if (!parsedCost) {
        setError(
          isTh
            ? "กรุณากรอกต้นทุนเป็นจำนวนเงินที่ไม่ติดลบ หรือเว้นว่างหากไม่ทราบ"
            : "Please enter a non-negative unit cost, or leave blank if unknown",
        );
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
          setError(json?.error?.message ?? (isTh ? "แก้ไขสินค้าไม่สำเร็จ" : "Failed to update product"));
          return;
        }
        setStatusMessage(
          isTh
            ? `อัปเดตสินค้า ${editing.sku} สำเร็จ (revision ${(json as ProductRecord).revision})`
            : `Updated product ${editing.sku} (revision ${(json as ProductRecord).revision})`,
        );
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
          setError(json?.error?.message ?? (isTh ? "สร้างสินค้าไม่สำเร็จ" : "Failed to create product"));
          return;
        }
        setStatusMessage(
          isTh
            ? `เพิ่มสินค้า ${(json as ProductRecord).sku} สำเร็จ`
            : `Created product ${(json as ProductRecord).sku}`,
        );
      }
      resetForm();
      await loadProducts();
    } catch {
      setUncertainOutcome(true);
      setError(
        isTh
          ? "ไม่สามารถยืนยันผลการบันทึกได้ กรุณากดตรวจสอบสถานะจริงก่อนดำเนินการต่อ"
          : "Unable to confirm save result. Please verify the current catalog state before continuing",
      );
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
        setError(json?.error?.message ?? (isTh ? "เก็บถาวรสินค้าไม่สำเร็จ" : "Failed to archive product"));
        return;
      }
      setStatusMessage(
        isTh ? `เก็บถาวรสินค้า ${archiveTarget.sku} แล้ว` : `Archived product ${archiveTarget.sku}`,
      );
      if (editing?.id === archiveTarget.id) resetForm();
      setArchiveTarget(null);
      await loadProducts();
    } catch {
      setUncertainOutcome(true);
      setError(
        isTh
          ? "ไม่สามารถยืนยันการเก็บถาวรได้ กรุณากดตรวจสอบสถานะจริง"
          : "Unable to confirm archive result. Please verify the current catalog state",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function requestTransfer(product: ProductRecord) {
    if (pendingSave) {
      setError(
        isTh
          ? "กำลังบันทึกผลวิเคราะห์อยู่ กรุณารอให้เสร็จก่อนส่งข้อมูลสินค้า"
          : "An analysis save is in progress. Please wait for it to finish before transferring a product",
      );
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
            <DsButton type="button" variant="secondary" onClick={() => void loadProducts()} className="min-h-11 md:min-h-8">
              {isTh ? "ตรวจสอบสถานะจริงจากคลังสินค้า" : "Verify current catalog state"}
            </DsButton>
          )}
        </div>
      )}
      {statusMessage && <DsNotice tone="success">{statusMessage}</DsNotice>}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[var(--px-muted)] sm:text-[13px]">
          {isTh
            ? "คลังสินค้าหลัก · เลือกสินค้าเพื่อส่งเข้า Decision Lab หรือจัดการราคาและต้นทุน"
            : "Product Catalog · Select a product to send to Decision Lab or manage price and cost"}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <DsButton
            type="button"
            variant="secondary"
            size="sm"
            data-testid="products-analytics-toggle"
            aria-expanded={analyticsOpen}
            onClick={() => setAnalyticsOpen((open) => !open)}
            className="min-h-11 md:min-h-7"
          >
            {analyticsOpen
              ? (isTh ? "ซ่อน Catalog Analytics" : "Hide Catalog Analytics")
              : (isTh ? "Catalog Analytics (หน้าปัจจุบัน)" : "Catalog Analytics (Current Page)")}
          </DsButton>
          <DsButton type="button" variant="primary" size="sm" onClick={openCreate} className="min-h-11 md:min-h-7">
            {isTh ? "เพิ่มสินค้าใหม่" : "Add Product"}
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
            catalogLoaded={catalogLoaded}
            catalogError={catalogError}
            onRetryLoad={() => {
              const failedRequest = failedCatalogRequestRef.current;
              void loadProducts(failedRequest?.cursor ?? null, failedRequest?.transition ?? "reset");
            }}
            pageNumber={cursorStack.length}
            hasPrev={cursorStack.length > 1}
            hasNext={Boolean(nextCursor)}
            pageSize={pageSize}
            search={search}
            statusFilter={statusFilter}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSearchChange={setSearch}
            onStatusFilterChange={setStatusFilter}
            onSortChange={(f, o) => {
              setSortBy(f);
              setSortOrder(o);
            }}
            onPageSizeChange={setPageSize}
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
          aria-label={isTh ? "ตรวจสอบรายละเอียดสินค้า" : "Product details inspector"}
          data-testid="product-inspector"
          className="min-w-0 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface)] p-4 [@media(min-width:1280px)_and_(min-height:680px)]:sticky [@media(min-width:1280px)_and_(min-height:680px)]:top-4"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--px-brand-text)]">PRODUCT INSPECTOR</p>
          <h2 className="mt-0.5 text-sm font-semibold text-[var(--px-ink)]">{isTh ? "รายละเอียดสินค้าที่เลือก" : "Selected Product Details"}</h2>
          {items.length === 0 ? (
            <p className="mt-3 text-xs leading-5 text-[var(--px-muted)]">
              {loading
                ? (isTh ? "กำลังโหลดรายละเอียดสินค้าจากคลังสินค้า..." : "Loading product details from catalog...")
                : catalogError
                  ? (isTh ? "ไม่สามารถแสดงรายละเอียดสินค้าได้ เนื่องจากโหลดคลังสินค้าไม่สำเร็จ" : "Unable to display product details because the catalog failed to load")
                  : !catalogLoaded
                    ? (isTh ? "กำลังโหลดรายละเอียดสินค้าจากคลังสินค้า..." : "Loading product details from catalog...")
                    : (isTh ? "ยังไม่มีสินค้าที่ตรงเงื่อนไขในหน้านี้" : "No matching products on this page")}
            </p>
          ) : (
            (() => {
              const activeProduct = items.find((i) => i.id === selectedProductId) ?? items[0]!;
              return (
                <div className="mt-3 space-y-3" data-selected-product-id={activeProduct.id}>
                  {(catalogError || (loading && catalogLoaded)) && (
                    <p
                      data-testid="products-inspector-refresh-warning"
                      role="status"
                      className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-2 text-xs leading-5 text-[var(--px-muted)]"
                    >
                      {catalogError
                        ? (isTh
                            ? "กำลังแสดงรายละเอียดจากการโหลดครั้งก่อน เนื่องจากโหลดข้อมูลล่าสุดไม่สำเร็จ"
                            : "Showing details from the previous load because the latest data failed to load")
                        : (isTh
                            ? "กำลังโหลดข้อมูลล่าสุด รายละเอียดนี้เป็นข้อมูลจากการโหลดครั้งก่อน"
                            : "Loading latest data. Details shown are from the previous load")}
                    </p>
                  )}
                  <div className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-3">
                    <p data-testid="inspector-product-sku" className="font-mono text-[11px] text-[var(--px-muted)]">{activeProduct.sku}</p>
                    <p data-testid="inspector-product-name" className="mt-0.5 text-sm font-semibold text-[var(--px-ink)]">{activeProduct.name}</p>
                    <p className="mt-0.5 text-xs text-[var(--px-muted)]">{activeProduct.category}</p>
                  </div>
                  <dl className="divide-y divide-[var(--px-border)] text-xs">
                    <div className="flex items-center justify-between py-2">
                      <dt className="text-[var(--px-muted)]">{isTh ? "ราคาขาย" : "Selling Price"}</dt>
                      <dd className="font-mono font-semibold tabular-nums text-[var(--px-ink)]">
                        {formatSatangToThb(activeProduct.unitPriceSatang)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <dt className="text-[var(--px-muted)]">{isTh ? "ต้นทุนต่อชิ้น" : "Unit Cost"}</dt>
                      <dd className="font-mono font-semibold tabular-nums text-[var(--px-ink)]">
                        {activeProduct.unitCostSatang === null ? (isTh ? "ไม่ทราบ" : "Unknown") : formatSatangToThb(activeProduct.unitCostSatang)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <dt className="text-[var(--px-muted)]">{isTh ? "สถานะ" : "Status"}</dt>
                      <dd className="font-medium text-[var(--px-ink)]">
                        {activeProduct.archivedAt ? (isTh ? "เก็บถาวร" : "Archived") : (isTh ? "ใช้งาน" : "Active")}
                      </dd>
                    </div>
                  </dl>
                  <div className="flex flex-col gap-2 pt-1">
                    <label className="text-[11px] text-[var(--px-muted)]">
                      {isTh ? "โหมดที่ส่งไป Decision Lab" : "Decision Lab Mode"}
                      <select
                        aria-label={isTh ? `เลือกโหมดสำหรับ ${activeProduct.sku}` : `Select mode for ${activeProduct.sku}`}
                        value={transferModes[activeProduct.id] ?? "ANALYSIS"}
                        onChange={(e) => setTransferModes((prev) => ({ ...prev, [activeProduct.id]: e.target.value as ProductTransferMode }))}
                        className="mt-1 min-h-11 w-full rounded-lg border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-xs text-[var(--px-ink)] md:min-h-9"
                      >
                        {PRODUCT_TRANSFER_MODES.map((m) => (
                          <option key={m.value} value={m.value}>
                            {isTh ? m.label : TRANSFER_MODE_EN_LABELS[m.value]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <DsButton
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => requestTransfer(activeProduct)}
                      className="min-h-11 w-full justify-center md:min-h-7"
                    >
                      {isTh ? "ส่งไปวิเคราะห์ใน Decision Lab" : "Send to Decision Lab"}
                    </DsButton>
                    {!activeProduct.archivedAt && (
                      <div className="grid grid-cols-2 gap-2">
                        <DsButton
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => startEdit(activeProduct)}
                          className="min-h-11 w-full justify-center md:min-h-7"
                        >
                          {isTh ? "แก้ไขสินค้านี้" : "Edit Product"}
                        </DsButton>
                        <DsButton
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setArchiveTarget(activeProduct)}
                          className="min-h-11 w-full justify-center md:min-h-7"
                        >
                          {isTh ? "เก็บถาวร" : "Archive"}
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
        ariaLabel={editing ? (isTh ? `แก้ไขสินค้า ${editing.sku}` : `Edit product ${editing.sku}`) : (isTh ? "เพิ่มสินค้าใหม่" : "Add Product")}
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
        ariaLabel={isTh ? "ยืนยันเก็บถาวรสินค้า" : "Confirm archive product"}
        onClose={() => {
          if (!submitting) setArchiveTarget(null);
        }}
      >
        {archiveTarget && (
          <div className="rounded-2xl border border-[var(--px-border)] bg-[var(--px-surface)] p-5 shadow-xl">
            <h3 className="text-base font-semibold text-[var(--px-ink)]">
              {isTh ? `เก็บถาวรสินค้า ${archiveTarget.sku} หรือไม่` : `Archive product ${archiveTarget.sku}?`}
            </h3>
            <p className="mt-2 text-sm text-[var(--px-muted)]">
              {isTh
                ? "การเก็บถาวรจะปิดการใช้งานสินค้านี้ในรายการปกติ แต่รายงานที่บันทึกไว้เดิมจะยังคงอยู่ครบถ้วน"
                : "Archiving removes this product from active listings, while existing saved reports remain intact."}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <DsButton type="button" variant="secondary" onClick={() => setArchiveTarget(null)} className="min-h-11 md:min-h-8">
                {isTh ? "ยกเลิก" : "Cancel"}
              </DsButton>
              <DsButton type="button" onClick={() => void confirmArchive()} className="min-h-11 md:min-h-8">
                {isTh ? "ยืนยันเก็บถาวร" : "Confirm Archive"}
              </DsButton>
            </div>
          </div>
        )}
      </DsDialog>

      <DsDialog
        open={Boolean(pendingTransfer)}
        ariaLabel={isTh ? "แทนที่แบบร่างปัจจุบันหรือไม่" : "Replace current draft?"}
        onClose={() => setPendingTransfer(null)}
      >
        {pendingTransfer && (
          <div className="rounded-2xl border border-[var(--px-border)] bg-[var(--px-surface)] p-5 shadow-xl">
            <h3 className="text-base font-semibold text-[var(--px-ink)]">
              {isTh ? "แทนที่แบบร่างปัจจุบันหรือไม่" : "Replace current draft?"}
            </h3>
            <p className="mt-2 text-sm text-[var(--px-muted)]">
              {isTh
                ? `คุณมีข้อมูลที่แก้ไขค้างอยู่ใน Decision Lab การส่งสินค้า ${pendingTransfer.product.sku} จะแทนที่แบบร่างเดิม`
                : `You have unsaved changes in Decision Lab. Sending product ${pendingTransfer.product.sku} will replace the current draft.`}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <DsButton type="button" variant="secondary" onClick={() => setPendingTransfer(null)} className="min-h-11 md:min-h-8">
                {isTh ? "ยกเลิก" : "Cancel"}
              </DsButton>
              <DsButton
                type="button"
                className="min-h-11 md:min-h-8"
                onClick={() => {
                  transferInput(buildProductTransferInput(pendingTransfer.product, pendingTransfer.mode));
                  setPendingTransfer(null);
                  router.push("/decision-lab");
                }}
              >
                {isTh ? "แทนที่แบบร่าง" : "Replace Draft"}
              </DsButton>
            </div>
          </div>
        )}
      </DsDialog>
    </div>
  );
}
