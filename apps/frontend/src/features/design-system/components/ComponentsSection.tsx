"use client";

import { useState } from "react";
import { DsBadge, DsButton, DsDialog, DsInput, DsNotice, DsProductThumbnail, DsSelect, PageHeader } from "../../../ui";

export function ComponentsSection() {
  const [samplePrice, setSamplePrice] = useState("2,000");
  const [sampleMode, setSampleMode] = useState("ANALYSIS");
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-5">
        <PageHeader
          title="PageHeader & DsDialog (Production Primitives)"
          description="องค์ประกอบจริงที่ใช้ร่วมกันใน Products, Decision Lab และ Reports"
          actions={
            <DsButton type="button" variant="secondary" onClick={() => setDialogOpen(true)}>
              เปิดตัวอย่าง DsDialog
            </DsButton>
          }
        />
        <pre className="overflow-x-auto rounded-lg bg-[var(--px-surface-raised)] p-3 font-mono text-xs text-[var(--px-text)]">
{`import { PageHeader, DsDialog, DsButton } from "@/ui";
<PageHeader title="..." description="..." actions={<DsButton>...</DsButton>} />
<DsDialog open={open} ariaLabel="...">{children}</DsDialog>`}
        </pre>
        <DsDialog open={dialogOpen} ariaLabel="ตัวอย่าง DsDialog">
          <div className="rounded-2xl border border-[var(--px-border)] bg-[var(--px-surface)] p-5 shadow-xl">
            <h3 className="text-base font-semibold text-[var(--px-ink)]">ตัวอย่าง DsDialog (Production Primitive)</h3>
            <p className="mt-2 text-sm text-[var(--px-muted)]">
              ใช้สำหรับหน้าต่างแก้ไขสินค้าและยืนยันการดำเนินการใน Products และ Decision Lab
            </p>
            <div className="mt-4 flex justify-end">
              <DsButton type="button" onClick={() => setDialogOpen(false)}>
                ปิดตัวอย่าง
              </DsButton>
            </div>
          </div>
        </DsDialog>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-5">
          <h2 className="text-lg font-semibold text-[var(--px-ink)]">ปุ่มและช่องกรอก (Buttons &amp; Controls)</h2>
          <div className="flex flex-wrap gap-2">
            <DsButton variant="primary">หลัก</DsButton>
            <DsButton variant="citron">Citron</DsButton>
            <DsButton variant="secondary">รอง</DsButton>
            <DsButton variant="ghost">Ghost</DsButton>
            <DsButton variant="danger">อันตราย</DsButton>
            <DsButton disabled>ปิดใช้งาน</DsButton>
          </div>
          <DsInput
            id="ds-price"
            label="ราคาขายต่อหน่วย (บาท)"
            value={samplePrice}
            onChange={(e) => setSamplePrice(e.target.value)}
            hint="ตัวอย่างช่องกรอกราคาที่ใช้จริงในระบบ"
          />
          <DsSelect
            id="ds-mode"
            label="โหมดจำลอง"
            value={sampleMode}
            onChange={(e) => setSampleMode(e.target.value)}
          >
            <option value="ANALYSIS">วิเคราะห์การเงิน</option>
            <option value="COMPARISON">เปรียบเทียบทางเลือก</option>
            <option value="FEASIBILITY">ประเมินเป้าหมาย</option>
          </DsSelect>
        </div>

        <div className="space-y-4 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-5">
          <h2 className="text-lg font-semibold text-[var(--px-ink)]">สถานะและการแจ้งเตือน (Feedback &amp; Badges)</h2>
          <div className="flex flex-wrap gap-2">
            <DsBadge tone="forest">MANUAL</DsBadge>
            <DsBadge tone="neutral">DEMO</DsBadge>
            <DsBadge tone="revenue">Revenue</DsBadge>
            <DsBadge tone="profit">Profit</DsBadge>
            <DsBadge tone="negative">Negative</DsBadge>
            <DsBadge tone="unknown">Unknown</DsBadge>
          </div>
          <div className="space-y-2.5">
            <DsNotice tone="success">บันทึกข้อมูลสำเร็จ — ผลลัพธ์ตรงตามสัญญาเซิร์ฟเวอร์</DsNotice>
            <DsNotice tone="danger">ไม่สามารถยืนยันผลการบันทึกได้ กรุณาตรวจสอบสถานะจริง</DsNotice>
          </div>
          <div className="border-t border-[var(--px-border)] pt-4">
            <p className="mb-2 text-xs font-medium text-[var(--px-muted)]">ภาพแทนสินค้า (DsProductThumbnail — Placeholder Identity)</p>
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
