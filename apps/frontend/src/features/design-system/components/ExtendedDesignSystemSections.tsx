"use client";

import { useState } from "react";
import {
  DS_ICON_CATALOG,
  DsAccordion,
  DsBadge,
  DsButton,
  DsButtonGroup,
  DsCard,
  DsCheckbox,
  DsChip,
  DsDrawer,
  DsDropdownMenu,
  DsEmptyState,
  DsIconButton,
  DsInput,
  DsNotice,
  DsPopover,
  DsProductThumbnail,
  DsProgress,
  DsRadioGroup,
  DsSeparator,
  DsSkeleton,
  DsSpinner,
  DsSwitch,
  DsTabs,
  DsTextarea,
  DsTooltip,
  IconEdit,
  IconPlus,
  IconTrash,
  MediaSlot,
} from "../../../ui";
import { HeroTransitionCascade } from "../../home/components/HeroTransitionCascade";

export function MaterialsSection() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <DsCard>
          <p className="text-xs font-mono text-[var(--px-muted)]">Solid Surface · --px-surface</p>
          <p className="mt-1 text-sm font-semibold text-[var(--px-ink)]">#111113</p>
          <p className="mt-1 text-xs text-[var(--px-muted)]">Primary analytical cards, tables, and form containers.</p>
        </DsCard>
        <DsCard elevated>
          <p className="text-xs font-mono text-[var(--px-muted)]">Elevated Surface · --px-surface-raised</p>
          <p className="mt-1 text-sm font-semibold text-[var(--px-ink)]">#19191D</p>
          <p className="mt-1 text-xs text-[var(--px-muted)]">Inputs, nested KPI blocks, and chart frames.</p>
        </DsCard>
        <div className="px-glass-nav rounded-xl p-4">
          <p className="text-xs font-mono text-[var(--px-citron)]">Liquid Glass · .px-glass-nav</p>
          <p className="mt-1 text-sm font-semibold text-[var(--px-ink)]">Opaque Fallback + Progressive Blur</p>
          <p className="mt-1 text-xs text-[var(--px-muted)]">Used on floating Home navigation over full-bleed media.</p>
        </div>
      </div>
      <DsCard>
        <p className="text-xs font-mono text-[var(--px-muted)]">Gradient Seams · .px-hero-fade-seam &amp; .px-section-fade-rule</p>
        <div className="mt-3 space-y-4">
          <div className="px-hero-fade-seam h-16 rounded-lg border border-[var(--px-border)]" />
          <div className="px-section-fade-rule w-full" />
        </div>
      </DsCard>
    </div>
  );
}

export function IconographySection() {
  const [size, setSize] = useState<16 | 20 | 24>(20);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-[var(--px-muted)]">Preview size:</span>
        {([16, 20, 24] as const).map((s) => (
          <DsButton key={s} variant={size === s ? "citron" : "secondary"} className="min-h-9 px-3 py-1 text-xs" onClick={() => setSize(s)}>
            {s}px
          </DsButton>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
        {DS_ICON_CATALOG.map(({ name, category, Component }) => (
          <DsCard key={name} elevated className="flex items-center gap-3 p-3">
            <Component size={size} className="text-[var(--px-ink)]" />
            <div className="min-w-0">
              <p className="truncate font-mono text-xs font-semibold text-[var(--px-ink)]">{name}</p>
              <p className="text-[11px] text-[var(--px-muted)]">{category}</p>
            </div>
          </DsCard>
        ))}
      </div>
    </div>
  );
}

export function ExtendedControlsSection() {
  const [checked, setChecked] = useState(true);
  const [sw, setSw] = useState(false);
  const [radio, setRadio] = useState<"ANALYSIS" | "COMPARISON">("ANALYSIS");
  const [tab, setTab] = useState<"overview" | "api">("overview");
  const [lastAction, setLastAction] = useState("ยังไม่ได้เลือก");
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="space-y-5">
      <DsCard className="space-y-4">
        <p className="text-sm font-semibold text-[var(--px-ink)]">Icon Buttons, Menus, Tooltips &amp; Popovers (READY_FOR_REUSE)</p>
        <div className="flex flex-wrap items-center gap-3">
          <DsTooltip content="เพิ่มรายการใหม่">
            <DsIconButton label="เพิ่ม"><IconPlus size={16} /></DsIconButton>
          </DsTooltip>
          <DsTooltip content="แก้ไขข้อมูล">
            <DsIconButton label="แก้ไข"><IconEdit size={16} /></DsIconButton>
          </DsTooltip>
          <DsIconButton label="ลบ"><IconTrash size={16} /></DsIconButton>
          <DsDropdownMenu
            triggerLabel="เมนูการดำเนินการ"
            items={[
              { id: "a", label: "ส่งไปวิเคราะห์ (Analysis)", onSelect: () => setLastAction("Analysis") },
              { id: "b", label: "ส่งไปเปรียบเทียบ (Comparison)", onSelect: () => setLastAction("Comparison") },
              { id: "c", label: "ส่งไปความอ่อนไหว (Sensitivity)", onSelect: () => setLastAction("Sensitivity") },
            ]}
          />
          <DsPopover triggerLabel="เปิด Popover">
            ตัวอย่างข้อมูลบริบทเพิ่มเติม (isolated demo — ไม่มีการเขียนข้อมูลจริง)
          </DsPopover>
          <span className="text-xs text-[var(--px-muted)]">เลือกล่าสุด: {lastAction}</span>
        </div>
        <DsSeparator />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <DsCheckbox checked={checked} onChange={setChecked} label="รวมสต็อกที่สอดคล้องกับช่วงเวลา" />
            <DsSwitch checked={sw} onChange={setSw} label="แสดงรายละเอียดอัตราส่วนแน่นอน" />
            <DsRadioGroup
              name="ds-demo-radio"
              value={radio}
              onChange={setRadio}
              options={[
                { value: "ANALYSIS", label: "วิเคราะห์การเงิน" },
                { value: "COMPARISON", label: "เปรียบเทียบทางเลือก" },
              ]}
            />
          </div>
          <div className="space-y-2">
            <DsTabs
              ariaLabel="ตัวอย่างแท็บ"
              value={tab}
              onChange={setTab}
              items={[
                { value: "overview", label: "ภาพรวม" },
                { value: "api", label: "Props API" },
              ]}
            />
            <DsTextarea rows={2} placeholder="หมายเหตุสมมติฐาน (DsTextarea)…" />
          </div>
        </div>
        <DsSeparator />
        <div className="space-y-3">
          <p className="text-xs font-semibold text-[var(--px-ink)]">Advanced Foundation Controls (READY_FOR_REUSE)</p>
          <div className="flex flex-wrap items-center gap-2">
            <DsChip label="ทั้งหมด" active />
            <DsChip label="Apparel" />
            <DsChip label="ไม่ทราบต้นทุน" onRemove={() => setLastAction("ลบชิป")} />
            <DsButtonGroup ariaLabel="ตัวอย่างกลุ่มปุ่ม">
              <button type="button" onClick={() => setLastAction("ตาราง")} className="px-3 py-1.5 text-xs text-[var(--px-ink)] hover:bg-[var(--px-surface-raised)]">ตาราง</button>
              <button type="button" onClick={() => setLastAction("การ์ด")} className="px-3 py-1.5 text-xs text-[var(--px-muted)] hover:bg-[var(--px-surface-raised)]">การ์ด</button>
            </DsButtonGroup>
            <DsButton variant="secondary" className="min-h-9 px-3 py-1.5 text-xs" onClick={() => setDrawerOpen(true)}>
              เปิด Drawer
            </DsButton>
          </div>
          <DsProgress value={68} label="ความครบถ้วนของข้อมูลต้นทุน (ตัวอย่าง)" />
          <DsAccordion title="รายละเอียดสัญญาและขอบเขตการคำนวณ (DsAccordion)">
            ใช้เลขจำนวนเต็มสตางค์ (BigInt) และอัตราส่วนลดรูป (reduced rational) จาก backend เท่านั้น ไม่คำนวณซ้ำในฝั่งเบราว์เซอร์
          </DsAccordion>
          <DsDrawer open={drawerOpen} title="ตัวอย่าง Drawer (DsDrawer)" onClose={() => setDrawerOpen(false)}>
            <p className="text-sm text-[var(--px-text)]">ใช้ native &lt;dialog&gt; รองรับปุ่ม Escape, backdrop click และ focus containment สำหรับฟอร์มหรือตัวกรองบนมือถือและเดสก์ท็อป</p>
          </DsDrawer>
        </div>
      </DsCard>
    </div>
  );
}

export function LayoutSection() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <DsCard>
        <p className="text-sm font-semibold text-[var(--px-ink)]">Full-Bleed Editorial Home</p>
        <p className="mt-1 text-xs text-[var(--px-muted)]">
          Full-width Hero (`left: 0, right: 100%`) behind floating `.px-glass-nav`, followed by `max-w-[90rem]` Financial Proof, Capabilities, and Reports sections.
        </p>
      </DsCard>
      <DsCard>
        <p className="text-sm font-semibold text-[var(--px-ink)]">Analytical Workspace Shell</p>
        <p className="mt-1 text-xs text-[var(--px-muted)]">
          Collapsible left sidebar on desktop (`md:flex`), horizontal nav on mobile, omitted on initial Home load (D06). Split 2-column form/result grid in Decision Lab.
        </p>
      </DsCard>
    </div>
  );
}

export function ProductComponentsSection() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <DsCard elevated className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <DsProductThumbnail sku="HD-001" name="Classic Hoodie" category="Apparel" size="md" />
          <div>
            <p className="font-mono text-xs font-semibold text-[var(--px-ink)]">HD-001</p>
            <p className="text-sm font-semibold text-[var(--px-ink)]">Classic Hoodie</p>
            <p className="text-xs text-[var(--px-muted)]">2,000.00 THB · ต้นทุน 1,300.00 THB</p>
          </div>
        </div>
        <DsBadge tone="neutral">DEMO</DsBadge>
      </DsCard>
      <DsCard elevated className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <DsProductThumbnail sku="PL-001" name="Cotton Polo" category="Apparel" size="md" />
          <div>
            <p className="font-mono text-xs font-semibold text-[var(--px-ink)]">PL-001</p>
            <p className="text-sm font-semibold text-[var(--px-ink)]">Cotton Polo</p>
            <p className="text-xs text-[var(--px-unknown-text)]">690.00 THB · ต้นทุน: ไม่ทราบ (≠ 0)</p>
          </div>
        </div>
        <DsBadge tone="unknown">UNKNOWN COST</DsBadge>
      </DsCard>
    </div>
  );
}

export function InteractionStatesSection() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <DsCard><p className="text-xs text-[var(--px-muted)]">Default / Hover / Focus</p><DsButton variant="citron" className="mt-2">คำนวณผล</DsButton></DsCard>
      <DsCard><p className="text-xs text-[var(--px-muted)]">Disabled / Pending</p><DsButton variant="secondary" disabled className="mt-2">กำลังบันทึก…</DsButton></DsCard>
      <DsCard><DsInput id="ds-invalid-demo" label="Validation Input" defaultValue="-100" error="ราคาขายต้องไม่ติดลบ" /></DsCard>
      <DsNotice tone="success">Success: ยืนยันผลจากเซิร์ฟเวอร์แล้ว</DsNotice>
      <DsNotice tone="warning">Warning: ผลเดิมถูกล้างเมื่อแก้ไขสมมติฐาน</DsNotice>
      <DsNotice tone="danger">Error: ไม่สามารถยืนยันผลได้ (HTTP 503)</DsNotice>
    </div>
  );
}

export function MotionSection() {
  const [replayKey, setReplayKey] = useState(0);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[var(--px-muted)]">
          Tokens: `--px-duration-fast` (140ms), `--px-duration-state` (190ms), `--px-ease-standard` (`cubic-bezier(0.2, 0.75, 0.25, 1)`).
        </p>
        <DsButton variant="secondary" className="min-h-9 px-3 py-1.5 text-xs" onClick={() => setReplayKey((k) => k + 1)}>
          เล่นซ้ำเอฟเฟกต์ (Replay)
        </DsButton>
      </div>
      <div className="relative h-32 overflow-hidden rounded-xl border border-[var(--px-border)] bg-[var(--px-canvas)]">
        <p className="p-4 text-xs text-[var(--px-muted)]">HeroTransitionCascade — 18 bounded CSS particles, 2 finite cycles, `prefers-reduced-motion` safe</p>
        <HeroTransitionCascade key={replayKey} />
      </div>
    </div>
  );
}

export function LoadingSection() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <DsCard className="space-y-3">
        <p className="text-sm font-semibold text-[var(--px-ink)]">Skeleton &amp; Spinner (READY_FOR_REUSE)</p>
        <DsSpinner label="กำลังโหลดคลังสินค้า…" />
        <DsSkeleton className="h-4 w-3/4" />
        <DsSkeleton className="h-4 w-1/2" />
      </DsCard>
      <DsEmptyState
        title="ยังไม่มีรายงานที่บันทึก"
        description="คำนวณผลใน Decision Lab แล้วกดบันทึกเพื่อเก็บภาพการตัดสินใจย้อนหลัง"
        action={<DsButton variant="citron" className="min-h-9 px-3 py-1.5 text-xs">ทดลองวิเคราะห์</DsButton>}
      />
    </div>
  );
}

export function ImageVideoSection({ mode }: { mode: "image" | "video" }) {
  if (mode === "image") {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <MediaSlot assetId="HOME-HERO-FG" label="FOREGROUND PRODUCT RENDER" ratioLabel="16:10 · 1600×1000 WebP/PNG ≤350KB" layerLabel="z-10 object-contain" tone="transparent" className="aspect-[16/10]" />
        <MediaSlot assetId="HOME-EDITORIAL-01" label="RETAIL EDITORIAL IMAGE" ratioLabel="16:10 · 1280×800 WebP ≤250KB" layerLabel="z-10 object-cover" tone="dark" className="aspect-[16/10]" />
      </div>
    );
  }
  return (
    <MediaSlot assetId="HOME-HERO-BG" label="HERO MOTION VIDEO" ratioLabel="Full-Bleed 16:9 · MP4/WebM 8-12s ≤2.5MB + WebP Poster ≤180KB" layerLabel="z-0 Full-Bleed · Mobile Poster Fallback" tone="dark" className="aspect-video max-w-2xl" />
  );
}

export function LanguageAccessibilitySection() {
  const [demoLocale, setDemoLocale] = useState<"TH" | "EN">("TH");
  return (
    <DsCard className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[var(--px-ink)]">Isolated Language Switcher Pattern (Design System Demo Only)</p>
          <p className="text-xs text-[var(--px-muted)]">Production remains Thai-first; full localization is SPECIFIED for future scope.</p>
        </div>
        <DsTabs
          ariaLabel="ตัวอย่างสลับภาษา"
          value={demoLocale}
          onChange={setDemoLocale}
          items={[
            { value: "TH", label: "TH · ไทย" },
            { value: "EN", label: "EN · English" },
          ]}
        />
      </div>
      <p className="text-sm text-[var(--px-text)]">
        {demoLocale === "TH"
          ? "ลองทางราคาก่อนลงมือจริง — กำไรขั้นต้นไม่ใช่กำไรสุทธิ และจำนวนขายเป็นสมมติฐาน"
          : "Test pricing before committing — gross profit is not net profit and quantity is an assumption."}
      </p>
    </DsCard>
  );
}

export function PerformanceUsageSection({ mode }: { mode: "performance" | "usage" }) {
  if (mode === "performance") {
    return (
      <DsCard className="space-y-2 text-xs leading-6 text-[var(--px-text)]">
        <p className="text-sm font-semibold text-[var(--px-ink)]">Measured Lab Baseline vs Proposed Budgets</p>
        <p>• Measured Home (`1440×900`): `LCP 240ms`, `CLS 0`, `362.5 KB` transfer, `9.54 MB` JS heap, `decisionStudioMounted = false` (D06).</p>
        <p>• Proposed M5–M6 Media Budgets: Hero video `≤2.5 MB`, poster `≤180 KB`, foreground render `≤350 KB`, editorial WebP `≤250 KB`.</p>
      </DsCard>
    );
  }
  return (
    <DsCard className="space-y-2 text-xs leading-6 text-[var(--px-text)]">
      <p className="text-sm font-semibold text-[var(--px-ink)]">Canonical Import Entrypoint &amp; Readiness Model</p>
      <p className="font-mono text-[var(--px-citron)]">import &#123; DsButton, DsDialog, DsProductThumbnail, MediaSlot &#125; from &quot;@/ui&quot;;</p>
      <p>• <strong>PRODUCTION:</strong> Used in live F01–F10 routes · <strong>READY_FOR_REUSE:</strong> Verified reusable primitives in `src/ui` · <strong>SPECIFIED:</strong> Deferred to M5 media or future scope.</p>
    </DsCard>
  );
}
