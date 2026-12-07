"use client";

import type { FormEvent } from "react";
import type { ProductRecord } from "@pronexia/contracts";
import { DsBadge, DsButton, DsInput } from "../../../components/ds/primitives";
import { useAppLocale } from "../../../lib/app-locale";

type ProductFormProps = {
  editing: ProductRecord | null;
  sku: string;
  name: string;
  category: string;
  priceThb: string;
  costThb: string;
  submitting: boolean;
  onSkuChange: (value: string) => void;
  onNameChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onPriceChange: (value: string) => void;
  onCostChange: (value: string) => void;
  onCancelEdit: () => void;
  onSubmit: (event: FormEvent) => void;
};

export function ProductForm({
  editing,
  sku,
  name,
  category,
  priceThb,
  costThb,
  submitting,
  onSkuChange,
  onNameChange,
  onCategoryChange,
  onPriceChange,
  onCostChange,
  onCancelEdit,
  onSubmit,
}: ProductFormProps) {
  const { isTh } = useAppLocale();
  return (
    <form
      onSubmit={onSubmit}
      className="px-settle rounded-xl border border-[var(--px-border)] bg-[var(--px-surface)] p-3.5 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--px-border)] pb-2">
        <div>
          <h2 className="text-sm font-semibold text-[var(--px-ink)]">
            {editing
              ? (isTh ? `แก้ไขสินค้า ${editing.sku}` : `Edit Product ${editing.sku}`)
              : (isTh ? "เพิ่มสินค้าใหม่" : "Add Product")}
          </h2>
          {editing && (
            <div className="mt-0.5 flex items-center gap-2">
              <DsBadge tone="neutral">Revision {editing.revision}</DsBadge>
              <span className="text-[11px] text-[var(--px-muted)]">
                {isTh ? "SKU แก้ไขไม่ได้" : "SKU cannot be edited"}
              </span>
            </div>
          )}
        </div>
        <DsButton type="button" variant="secondary" size="sm" onClick={onCancelEdit} disabled={submitting}>
          {editing ? (isTh ? "ยกเลิกแก้ไข" : "Cancel Edit") : (isTh ? "ปิด" : "Close")}
        </DsButton>
      </div>

      <div className="mt-3 grid gap-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <DsInput
            id="product-sku"
            label={isTh ? "รหัสสินค้า (SKU)" : "Product Code (SKU)"}
            value={sku}
            disabled={Boolean(editing) || submitting}
            onChange={(e) => onSkuChange(e.target.value)}
          />
          <DsInput
            id="product-category"
            label={isTh ? "หมวดหมู่ (ไม่บังคับ)" : "Category (optional)"}
            value={category}
            disabled={submitting}
            onChange={(e) => onCategoryChange(e.target.value)}
          />
        </div>
        <DsInput
          id="product-name"
          label={isTh ? "ชื่อสินค้า" : "Product Name"}
          value={name}
          disabled={submitting}
          onChange={(e) => onNameChange(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-2.5">
          <DsInput
            id="product-price"
            label={isTh ? "ราคาขาย (THB)" : "Selling Price (THB)"}
            value={priceThb}
            disabled={submitting}
            onChange={(e) => onPriceChange(e.target.value)}
          />
          <DsInput
            id="product-cost"
            label={isTh ? "ต้นทุน (THB, เว้นว่าง=ไม่ทราบ)" : "Unit Cost (THB, blank = unknown)"}
            value={costThb}
            disabled={submitting}
            onChange={(e) => onCostChange(e.target.value)}
          />
        </div>
      </div>

      <div className="mt-3.5">
        <DsButton type="submit" disabled={submitting} className="w-full">
          {submitting
            ? (isTh ? "กำลังบันทึก..." : "Saving...")
            : editing
              ? (isTh ? "บันทึกการแก้ไข" : "Save Changes")
              : (isTh ? "สร้างสินค้า" : "Create Product")}
        </DsButton>
      </div>
    </form>
  );
}
