"use client";

import { useRef, useState } from "react";
import type { ProductListResponse, ProductRecord } from "@pronexia/contracts";
import { useDraftTransfer } from "../../../components/DraftTransfer";
import { DsButton, DsDialog } from "../../../ui";
import {
  buildProductTransferInput,
  type ProductTransferMode,
} from "../../products/model/product-transfer";

type ProductCatalogPickerProps = {
  activeMode: ProductTransferMode;
  disabled?: boolean;
};

export function ProductCatalogPicker({ activeMode, disabled = false }: ProductCatalogPickerProps) {
  const { transferInput, draftDirty, pendingSave } = useDraftTransfer();
  const saveInFlight = pendingSave?.status === "SAVING";
  const lockDraft = disabled || saveInFlight;
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<ProductRecord[]>([]);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmProduct, setConfirmProduct] = useState<ProductRecord | null>(null);
  const requestSeqRef = useRef(0);

  async function fetchActiveProducts(queryText: string) {
    const seq = ++requestSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        status: "ACTIVE",
        limit: "50",
        sortBy: "sku",
        sortOrder: "asc",
      });
      if (queryText.trim()) params.set("search", queryText.trim());
      const res = await fetch(`/api/v1/products?${params}`, {
        cache: "no-store",
      });
      if (seq !== requestSeqRef.current) return;
      if (!res.ok) {
        setError("ไม่สามารถโหลดคลังสินค้าได้ (ต้องเปิดฐานข้อมูล)");
        return;
      }
      const data = (await res.json()) as ProductListResponse;
      if (seq !== requestSeqRef.current) return;
      setItems(data.items);
      setSelectedId((prev) =>
        prev && data.items.some((item) => item.id === prev) ? prev : (data.items[0]?.id ?? ""),
      );
    } catch {
      if (seq === requestSeqRef.current) setError("ไม่สามารถเชื่อมต่อคลังสินค้าได้");
    } finally {
      if (seq === requestSeqRef.current) setLoading(false);
    }
  }

  async function toggleOpen() {
    const next = !open;
    setOpen(next);
    if (next) {
      await fetchActiveProducts(search);
    }
  }

  function applySelected() {
    if (lockDraft) return;
    const product = items.find((item) => item.id === selectedId);
    if (!product) return;
    if (draftDirty) {
      setConfirmProduct(product);
      return;
    }
    transferInput(buildProductTransferInput(product, activeMode));
    setOpen(false);
  }

  return (
    <div className="relative">
      <DsButton
        type="button"
        variant="secondary"
        disabled={lockDraft}
        onClick={() => void toggleOpen()}
      >
        เลือกจากคลังสินค้า
      </DsButton>

      {open && (
        <div className="px-settle mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface)] p-3 shadow-sm">
          <input
            type="search"
            aria-label="ค้นหาสินค้าในคลัง"
            placeholder="ค้นหา SKU หรือชื่อ..."
            value={search}
            disabled={lockDraft}
            onChange={(e) => {
              const nextSearch = e.target.value;
              setSearch(nextSearch);
              void fetchActiveProducts(nextSearch);
            }}
            className="min-h-9 w-44 rounded-lg border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-xs text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
          />
          {loading ? (
            <span className="text-xs text-[var(--px-muted)]">กำลังโหลดคลังสินค้า...</span>
          ) : error ? (
            <span className="text-xs text-[var(--px-negative-text)]">{error}</span>
          ) : items.length === 0 ? (
            <span className="text-xs text-[var(--px-muted)]">ยังไม่มีสินค้าที่ใช้งานอยู่ในคลัง</span>
          ) : (
            <>
              <label htmlFor="decision-lab-product-picker" className="sr-only">
                เลือกสินค้าจากคลัง
              </label>
              <select
                id="decision-lab-product-picker"
                value={selectedId}
                disabled={lockDraft}
                onChange={(e) => setSelectedId(e.target.value)}
                className="min-h-9 rounded-lg border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-xs text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
              >
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.sku} · {item.name}
                  </option>
                ))}
              </select>
              <DsButton type="button" disabled={lockDraft} onClick={applySelected}>
                โหลดเข้าสู่โหมดนี้
              </DsButton>
            </>
          )}
        </div>
      )}

      <DsDialog
        open={Boolean(confirmProduct)}
        ariaLabel="ยืนยันแทนที่แบบร่างด้วยสินค้าจากคลัง"
        onClose={() => setConfirmProduct(null)}
      >
        {confirmProduct && (
          <div className="rounded-2xl border border-[var(--px-border)] bg-[var(--px-surface)] p-5 shadow-xl">
            <h3 className="text-base font-semibold text-[var(--px-ink)]">แทนที่แบบร่างปัจจุบันหรือไม่</h3>
            <p className="mt-2 text-sm text-[var(--px-muted)]">
              การโหลดสินค้า {confirmProduct.sku} จะแทนที่ข้อมูลที่แก้ไขค้างอยู่ในโหมดปัจจุบัน (ไม่คำนวณหรือบันทึกอัตโนมัติ)
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <DsButton type="button" variant="secondary" onClick={() => setConfirmProduct(null)}>
                ยกเลิก
              </DsButton>
              <DsButton
                type="button"
                disabled={lockDraft}
                onClick={() => {
                  if (lockDraft) return;
                  transferInput(buildProductTransferInput(confirmProduct, activeMode));
                  setConfirmProduct(null);
                  setOpen(false);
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
