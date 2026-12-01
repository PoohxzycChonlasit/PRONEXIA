"use client";

import { DsFinancialBarTexture, DsKpiCard, MediaSlot } from "../../../ui";

export function VisualizationSection() {
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[var(--px-ink)]">
          การ์ดตัวเลขการเงิน (DsKpiCard — Synthetic Cotton Tee Proof)
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <DsKpiCard label="รายรับ (Revenue)" value="200,000.00 THB" subtext="100 ชิ้น × 2,000.00 THB" accent="revenue" />
          <DsKpiCard label="ต้นทุนขาย (COGS)" value="130,000.00 THB" subtext="100 ชิ้น × 1,300.00 THB" accent="cost" />
          <DsKpiCard label="กำไรขั้นต้น (Gross Profit)" value="70,000.00 THB" subtext="อัตรากำไร 35% (7/20)" accent="profit" />
        </div>
      </section>

      <section className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-5">
        <h2 className="text-lg font-semibold text-[var(--px-ink)]">
          พื้นผิวกราฟเชิงโครงสร้าง (DsFinancialBarTexture — Reduced-Motion Safe)
        </h2>
        <div className="relative mt-4 h-36 overflow-hidden rounded-lg bg-[var(--px-graphite)] p-3">
          <DsFinancialBarTexture id="ds-cotton-tee" costShare={65} grossProfitShare={35} selected />
        </div>
      </section>

      <section className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-5">
        <h2 className="text-lg font-semibold text-[var(--px-ink)]">
          โครงสร้างพื้นที่สื่อแบบซ้อนชั้น (MediaSlot — M4 Placeholder Geometry)
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <MediaSlot
            assetId="DS-DEMO-HERO"
            label="HERO MOTION VIDEO"
            ratioLabel="16:9 · Static Fallback"
            layerLabel="z-0 Background"
            tone="dark"
            className="aspect-video"
          />
          <MediaSlot
            assetId="DS-DEMO-EDITORIAL"
            label="RETAIL EDITORIAL IMAGE"
            ratioLabel="16:10 · Focal Center"
            layerLabel="z-10 Editorial"
            tone="light"
            className="aspect-[16/10]"
          />
        </div>
      </section>
    </div>
  );
}
