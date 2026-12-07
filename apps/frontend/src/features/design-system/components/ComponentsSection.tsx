"use client";

import { useState } from "react";
import { DsBadge, DsButton, DsDialog, DsInput, DsNotice, DsProductThumbnail, DsSelect, PageHeader } from "../../../ui";
import { useAppLocale } from "../../../lib/app-locale";

export function ComponentsSection() {
  const { isTh } = useAppLocale();
  const [samplePrice, setSamplePrice] = useState("2,000");
  const [sampleMode, setSampleMode] = useState("ANALYSIS");
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-5">
        <PageHeader
          title="PageHeader & DsDialog (Production Primitives)"
          description={isTh ? "องค์ประกอบจริงที่ใช้ร่วมกันใน Products, Decision Lab และ Reports" : "Production primitives shared across Products, Decision Lab, and Reports"}
          actions={
            <DsButton type="button" variant="secondary" onClick={() => setDialogOpen(true)}>
              {isTh ? "เปิดตัวอย่าง DsDialog" : "Open DsDialog preview"}
            </DsButton>
          }
        />
        <pre className="overflow-x-auto rounded-lg bg-[var(--px-surface-raised)] p-3 font-mono text-xs text-[var(--px-text)]">
{`import { PageHeader, DsDialog, DsButton } from "@/ui";
<PageHeader title="..." description="..." actions={<DsButton>...</DsButton>} />
<DsDialog open={open} ariaLabel="...">{children}</DsDialog>`}
        </pre>
        <DsDialog open={dialogOpen} ariaLabel={isTh ? "ตัวอย่าง DsDialog" : "DsDialog preview"}>
          <div className="rounded-2xl border border-[var(--px-border)] bg-[var(--px-surface)] p-5 shadow-xl">
            <h3 className="text-base font-semibold text-[var(--px-ink)]">
              {isTh ? "ตัวอย่าง DsDialog (Production Primitive)" : "DsDialog Preview (Production Primitive)"}
            </h3>
            <p className="mt-2 text-sm text-[var(--px-muted)]">
              {isTh
                ? "ใช้สำหรับหน้าต่างแก้ไขสินค้าและยืนยันการดำเนินการใน Products และ Decision Lab"
                : "Used for product edit modals and confirmation dialogs in Products and Decision Lab"}
            </p>
            <div className="mt-4 flex justify-end">
              <DsButton type="button" onClick={() => setDialogOpen(false)}>
                {isTh ? "ปิดตัวอย่าง" : "Close preview"}
              </DsButton>
            </div>
          </div>
        </DsDialog>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-5">
          <h2 className="text-lg font-semibold text-[var(--px-ink)]">
            {isTh ? "ปุ่มและช่องกรอก (Buttons & Controls)" : "Buttons & Controls"}
          </h2>
          <div className="flex flex-wrap gap-2">
            <DsButton variant="primary">{isTh ? "หลัก" : "Primary"}</DsButton>
            <DsButton variant="secondary">{isTh ? "รอง" : "Secondary"}</DsButton>
            <DsButton variant="ghost">Ghost</DsButton>
            <DsButton variant="danger">{isTh ? "อันตราย" : "Danger"}</DsButton>
            <DsButton disabled>{isTh ? "ปิดใช้งาน" : "Disabled"}</DsButton>
          </div>
          <DsInput
            id="ds-price"
            label={isTh ? "ราคาขายต่อหน่วย (บาท)" : "Unit selling price (THB)"}
            value={samplePrice}
            onChange={(e) => setSamplePrice(e.target.value)}
            hint={isTh ? "ตัวอย่างช่องกรอกราคาที่ใช้จริงในระบบ" : "Example of a production price input field"}
          />
          <DsSelect
            id="ds-mode"
            label={isTh ? "โหมดจำลอง" : "Simulation mode"}
            value={sampleMode}
            onChange={(e) => setSampleMode(e.target.value)}
          >
            <option value="ANALYSIS">{isTh ? "วิเคราะห์การเงิน" : "Financial analysis"}</option>
            <option value="COMPARISON">{isTh ? "เปรียบเทียบทางเลือก" : "Compare options"}</option>
            <option value="FEASIBILITY">{isTh ? "ประเมินเป้าหมาย" : "Goal feasibility"}</option>
          </DsSelect>
        </div>

        <div className="space-y-4 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-5">
          <h2 className="text-lg font-semibold text-[var(--px-ink)]">
            {isTh ? "สถานะและการแจ้งเตือน (Feedback & Badges)" : "Feedback & Badges"}
          </h2>
          <div className="flex flex-wrap gap-2">
            <DsBadge tone="neutral">MANUAL</DsBadge>
            <DsBadge tone="neutral">DEMO</DsBadge>
            <DsBadge tone="revenue">Revenue</DsBadge>
            <DsBadge tone="profit">Profit</DsBadge>
            <DsBadge tone="negative">Negative</DsBadge>
            <DsBadge tone="unknown">Unknown</DsBadge>
          </div>
          <div className="space-y-2.5">
            <DsNotice tone="success">
              {isTh
                ? "บันทึกข้อมูลสำเร็จ — ผลลัพธ์ตรงตามสัญญาเซิร์ฟเวอร์"
                : "Saved successfully — result matches server contract"}
            </DsNotice>
            <DsNotice tone="danger">
              {isTh
                ? "ไม่สามารถยืนยันผลการบันทึกได้ กรุณาตรวจสอบสถานะจริง"
                : "Could not verify save outcome — please check actual status"}
            </DsNotice>
          </div>
          <div className="border-t border-[var(--px-border)] pt-4">
            <p className="mb-2 text-xs font-medium text-[var(--px-muted)]">
              {isTh ? "ภาพแทนสินค้า (DsProductThumbnail — Placeholder Identity)" : "Product Thumbnail (DsProductThumbnail — Placeholder Identity)"}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <DsProductThumbnail sku="TEE-001" name="Classic Cotton Tee" category="T-Shirts" size="sm" />
              <DsProductThumbnail sku="DEN-002" name="Selvedge Denim Jacket" category="Denim" size="md" />
              <DsProductThumbnail sku="HOD-001" name="Everyday Hoodie" category="Hoodies" size="md" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
