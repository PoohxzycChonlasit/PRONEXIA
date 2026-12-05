"use client";

import { useState } from "react";
import {
  DS_ICON_CATALOG,
  DsAccordion,
  DsAlertDialog,
  DsBadge,
  DsBreadcrumbs,
  DsButton,
  DsButtonGroup,
  DsCard,
  DsCheckbox,
  DsChip,
  DsDescriptionList,
  DsDrawer,
  DsDropdownMenu,
  DsEmptyState,
  DsIconButton,
  DsInput,
  DsNotice,
  DsPagination,
  DsPopover,
  DsProductThumbnail,
  DsProgress,
  DsRadioGroup,
  DsSearchInput,
  DsSeparator,
  DsSkeleton,
  DsSlider,
  DsSpinner,
  DsSwitch,
  DsTabs,
  DsTextarea,
  DsToast,
  DsToggleButton,
  DsTooltip,
  IconEdit,
  IconPlus,
  IconTrash,
  MediaSlot,
} from "../../../ui";
import { MaterialSurface } from "../../../components/material";
import { HeroTransitionCascade } from "../../home/components/HeroTransitionCascade";

const MATERIAL_SPECIMENS = [
  { id: "a", variant: "satin-ceramic", name: "A · Satin Ceramic", note: "Primary ceramic surface" },
  { id: "d", variant: "clear-glass", name: "D · Clear Coated Glass", note: "Featured translucent surface" },
  { id: "e", variant: "pearl-ceramic", name: "E · Pearl Ceramic", note: "Selective emphasis surface" },
] as const;

export function MaterialsSection() {
  return (
    <div className="space-y-6">
      <section aria-labelledby="approved-materials-title" className="space-y-3">
        <div>
          <h3 id="approved-materials-title" className="text-sm font-semibold text-[var(--px-ink)]">Approved materials · A / D / E</h3>
          <p className="mt-1 text-xs text-[var(--px-muted)]">Scoped specimens use the shared material primitives. Tab to each control to inspect its keyboard focus treatment.</p>
        </div>
        <div className="pxMaterialScope grid min-w-0 gap-3 rounded-xl bg-[var(--mat-canvas)] p-3 text-[var(--mat-ink)] sm:grid-cols-2 sm:p-4 lg:grid-cols-3">
          {MATERIAL_SPECIMENS.map(({ id, variant, name, note }) => (
            <div key={id} className="min-w-0 space-y-2">
              <MaterialSurface
                variant={variant}
                density="normal"
                depth="standard"
                data-testid={`material-${id}-normal`}
                className="min-h-36"
              >
                <p className="text-xs font-semibold text-[var(--mat-ink)]">{name}</p>
                <p className="mt-1 min-h-8 text-xs leading-5 text-[var(--mat-ink-secondary)]">{note} · Normal density</p>
              </MaterialSurface>
              <MaterialSurface
                variant={variant}
                density="compact"
                depth="subtle"
                data-testid={`material-${id}-compact`}
              >
                <p className="text-xs font-medium text-[var(--mat-ink)]">{name} · Compact</p>
              </MaterialSurface>
            </div>
          ))}
          <MaterialSurface
            as="button"
            type="button"
            variant="satin-ceramic"
            density="normal"
            depth="standard"
            interactive
            data-testid="material-interactive-focus"
            aria-label="ตัวอย่างพื้นผิวโต้ตอบ ใช้ปุ่ม Tab เพื่อตรวจสอบโฟกัส"
            className="min-h-11 w-full text-left font-sans sm:col-span-2 lg:col-span-3"
          >
            <span className="block text-xs font-semibold text-[var(--mat-ink)]">Interactive surface · Keyboard focus</span>
            <span className="mt-1 block text-xs leading-5 text-[var(--mat-ink-secondary)]">ใช้ Tab เพื่อดูวงโฟกัส และเปิด reduced motion เพื่อตรวจสอบการเคลื่อนไหว</span>
          </MaterialSurface>
          <MaterialSurface as="button" type="button" variant="clear-glass" density="compact" interactive data-testid="material-glass-focus" className="min-h-11 w-full text-left sm:col-span-2 lg:col-span-3">
            <span className="text-xs font-semibold text-[var(--mat-ink)]">D · Interactive glass focus</span>
          </MaterialSurface>
          <MaterialSurface variant="satin-ceramic" density="compact" depth="subtle" data-testid="material-subtle-parent" className="sm:col-span-2 lg:col-span-3">
            <MaterialSurface variant="satin-ceramic" density="compact" depth="standard" data-testid="material-standard-child">
              <p className="text-xs font-semibold text-[var(--mat-ink)]">Nested standard depth</p>
            </MaterialSurface>
          </MaterialSurface>
          <MaterialSurface
            variant="clear-glass"
            density="compact"
            depth="subtle"
            transparency="opaque"
            data-testid="material-d-opaque-fallback"
            className="sm:col-span-2 lg:col-span-3"
          >
            <p className="text-xs font-semibold text-[var(--mat-ink)]">D · Opaque fallback</p>
            <p className="mt-1 text-xs leading-5 text-[var(--mat-ink-secondary)]">ใช้พื้นผิวทึบเมื่อความโปร่งใสหรือเอฟเฟกต์พื้นหลังไม่พร้อมใช้งาน</p>
          </MaterialSurface>
        </div>
      </section>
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
          <p className="text-xs font-mono text-[var(--px-active-text)]">Liquid Glass · .px-glass-nav</p>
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
          <DsButton key={s} variant={size === s ? "selected" : "secondary"} className="min-h-9 px-3 py-1 text-xs" onClick={() => setSize(s)}>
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
  const [btnVariant, setBtnVariant] = useState<"primary" | "secondary" | "selected" | "ghost" | "danger">("selected");
  const [btnSize, setBtnSize] = useState<"sm" | "md" | "lg">("md");
  const [btnLoading, setBtnLoading] = useState(false);
  const [checked, setChecked] = useState(true);
  const [sw, setSw] = useState(false);
  const [radio, setRadio] = useState<"ANALYSIS" | "COMPARISON">("ANALYSIS");
  const [tab, setTab] = useState<"overview" | "api">("overview");
  const [lastAction, setLastAction] = useState("ยังไม่ได้เลือก");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sliderVal, setSliderVal] = useState(25);
  const [page, setPage] = useState(1);
  const [togglePressed, setTogglePressed] = useState(false);
  const [showToast, setShowToast] = useState(false);

  return (
    <div className="space-y-5">
      <DsCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-[var(--px-ink)]">Interactive Button Workbench (DsButton)</p>
          <span className="font-mono text-[11px] text-[var(--px-muted)]">
            variant=&quot;{btnVariant}&quot; size=&quot;{btnSize}&quot; loading=&#123;{String(btnLoading)}&#125;
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(["primary", "secondary", "selected", "ghost", "danger"] as const).map((v) => (
            <DsChip key={v} label={v} active={btnVariant === v} onClick={() => setBtnVariant(v)} />
          ))}
          <DsSeparator />
          {(["sm", "md", "lg"] as const).map((s) => (
            <DsChip key={s} label={`size:${s}`} active={btnSize === s} onClick={() => setBtnSize(s)} />
          ))}
          <DsSwitch checked={btnLoading} onChange={setBtnLoading} label="loading" />
        </div>
        <div className="flex items-center gap-3 rounded-lg border border-[var(--px-border)] bg-[var(--px-canvas)] p-4">
          <DsButton
            variant={btnVariant}
            size={btnSize}
            loading={btnLoading}
            onClick={() => setLastAction(`DsButton(${btnVariant}/${btnSize})`)}
          >
            คำนวณผลตัวอย่าง
          </DsButton>
        </div>
      </DsCard>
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
          <DsSeparator />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3">
              <DsSearchInput value={searchQuery} onChange={setSearchQuery} placeholder="ค้นหา SKU หรือชื่อสินค้า…" />
              <DsSlider label="สัดส่วนส่วนลดจำลอง (DsSlider)" value={sliderVal} min={0} max={60} step={5} unit="%" onChange={setSliderVal} />
              <DsBreadcrumbs items={[{ label: "หน้าแรก", href: "/" }, { label: "ระบบออกแบบ", href: "/design-system" }, { label: "UI Components" }]} />
              <DsPagination page={page} totalPages={5} onPageChange={setPage} />
            </div>
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <DsToggleButton pressed={togglePressed} onPressedChange={setTogglePressed}>
                  {togglePressed ? "โหมดเปรียบเทียบ: เปิด" : "โหมดเปรียบเทียบ: ปิด"}
                </DsToggleButton>
                <DsButton size="sm" variant="secondary" onClick={() => setShowToast(true)}>แสดง Toast</DsButton>
                <DsButton size="sm" variant="danger" onClick={() => setAlertOpen(true)}>เปิด AlertDialog</DsButton>
              </div>
              {showToast ? (
                <DsToast tone="success" message="บันทึกการตั้งค่าตัวอย่างสำเร็จ (isolated demo)" onDismiss={() => setShowToast(false)} />
              ) : null}
              <DsDescriptionList
                items={[
                  { term: "คำค้นหาปัจจุบัน", value: searchQuery || "—" },
                  { term: "ส่วนลดจำลอง", value: `${sliderVal}%` },
                ]}
              />
            </div>
          </div>
          <DsAlertDialog
            open={alertOpen}
            title="ยืนยันการลบรายการตัวอย่าง (DsAlertDialog)"
            description="นี่คือตัวอย่าง AlertDialog สำหรับการยืนยันที่มีผลกระทบสูง ไม่มีการแก้ไขข้อมูลจริง"
            onConfirm={() => {
              setLastAction("ยืนยัน AlertDialog");
              setAlertOpen(false);
            }}
            onCancel={() => setAlertOpen(false)}
          />
        </div>
      </DsCard>
    </div>
  );
}

export function LayoutSection() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <DsCard className="space-y-3">
        <p className="text-sm font-semibold text-[var(--px-ink)]">Full-Bleed Editorial Home (320–1920px)</p>
        <div className="overflow-hidden rounded-lg border border-[var(--px-border)] bg-[var(--px-canvas)] p-2.5 text-[10px] font-mono">
          <div className="px-glass-nav mb-2 flex justify-between rounded-md px-2 py-1 text-[var(--px-active-text)]">
            <span>PX · Glass Navbar (z-20)</span>
            <span>หน้าแรก / วิเคราะห์ / รายงาน</span>
          </div>
          <div className="grid gap-2 rounded-md border border-dashed border-[var(--px-border-strong)] p-2 sm:grid-cols-2">
            <div className="rounded bg-[var(--px-surface)] p-2 text-[var(--px-ink)]">Headline + CTA (z-10)</div>
            <div className="rounded bg-[var(--px-surface-raised)] p-2 text-[var(--px-muted)]">HOME-HERO-FG (16:10)</div>
          </div>
        </div>
      </DsCard>
      <DsCard className="space-y-3">
        <p className="text-sm font-semibold text-[var(--px-ink)]">Analytical Workspace Shell (D06 Lazy Mount)</p>
        <div className="grid grid-cols-[4rem_minmax(0,1fr)] gap-2 overflow-hidden rounded-lg border border-[var(--px-border)] bg-[var(--px-canvas)] p-2.5 text-[10px] font-mono">
          <div className="rounded bg-[var(--px-surface)] p-2 text-[var(--px-muted)]">Sidebar</div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded bg-[var(--px-surface)] p-2 text-[var(--px-ink)]">Inputs Form</div>
            <div className="rounded bg-[var(--px-surface-raised)] p-2 text-[var(--px-profit-text)]">Results + Chart</div>
          </div>
        </div>
      </DsCard>
    </div>
  );
}

export function ProductComponentsSection() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <DsCard elevated className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <DsProductThumbnail sku="TEE-001" name="Classic Cotton Tee" category="T-Shirts" size="md" />
          <div>
            <p className="font-mono text-xs font-semibold text-[var(--px-ink)]">TEE-001</p>
            <p className="text-sm font-semibold text-[var(--px-ink)]">Classic Cotton Tee</p>
            <p className="text-xs text-[var(--px-muted)]">2,000.00 THB · ต้นทุน 1,300.00 THB</p>
          </div>
        </div>
        <DsBadge tone="neutral">DEMO</DsBadge>
      </DsCard>
      <DsCard elevated className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <DsProductThumbnail sku="HOD-001" name="Everyday Hoodie" category="Hoodies" size="md" />
          <div>
            <p className="font-mono text-xs font-semibold text-[var(--px-ink)]">HOD-001</p>
            <p className="text-sm font-semibold text-[var(--px-ink)]">Everyday Hoodie</p>
            <p className="text-xs text-[var(--px-muted)]">1,690.00 THB · ต้นทุน 950.00 THB</p>
          </div>
        </div>
        <DsBadge tone="neutral">DEMO</DsBadge>
      </DsCard>
    </div>
  );
}

export function InteractionStatesSection() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <DsCard><p className="text-xs text-[var(--px-muted)]">Default / Hover / Focus</p><DsButton variant="primary" className="mt-2">คำนวณผล</DsButton></DsCard>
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
  const [staggerVisible, setStaggerVisible] = useState(true);
  const [durationMs, setDurationMs] = useState<140 | 190 | 420>(190);
  const [shifted, setShifted] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[var(--px-muted)]">
          Tokens: `--px-duration-fast` (140ms), `--px-duration-state` (190ms), `--px-ease-standard` (`cubic-bezier(0.2, 0.75, 0.25, 1)`).
        </p>
        <div className="flex flex-wrap gap-2">
          {([140, 190, 420] as const).map((ms) => (
            <DsButton
              key={ms}
              size="sm"
              variant={durationMs === ms ? "selected" : "secondary"}
              onClick={() => setDurationMs(ms)}
            >
              {ms}ms
            </DsButton>
          ))}
          <DsButton size="sm" variant="secondary" onClick={() => setStaggerVisible((v) => !v)}>
            {staggerVisible ? "ซ่อน Stagger" : "แสดง Stagger"}
          </DsButton>
          <DsButton size="sm" variant="primary" onClick={() => setReplayKey((k) => k + 1)}>
            เล่นซ้ำพาร์ติเคิล (Replay)
          </DsButton>
        </div>
      </div>
      <DsCard className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[var(--px-ink)]">
            Interactive Duration Preview ({durationMs}ms · cubic-bezier(0.2, 0.75, 0.25, 1))
          </p>
          <DsButton size="sm" variant="secondary" onClick={() => setShifted((s) => !s)}>
            ทดสอบการเคลื่อนไหว
          </DsButton>
        </div>
        <div className="relative h-8 overflow-hidden rounded-lg border border-[var(--px-border)] bg-[var(--px-canvas)] p-1">
          <div
            data-testid="motion-duration-indicator"
            style={{ transitionDuration: `${durationMs}ms` }}
            className={`h-full w-24 rounded-md bg-[var(--px-active-fill)] transition-transform ease-[var(--px-ease-standard)] motion-reduce:transition-none ${
              shifted ? "translate-x-40" : "translate-x-0"
            }`}
          />
        </div>
      </DsCard>
      <div className="grid gap-3 sm:grid-cols-3">
        {["140ms Fast", "190ms State", "Active Press"].map((label, idx) => (
          <div
            key={label}
            style={{ transitionDelay: `${idx * 45}ms`, transitionDuration: `${durationMs}ms` }}
            className={`rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-3 text-xs transition-all ease-[var(--px-ease-standard)] motion-reduce:transition-none ${
              staggerVisible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
            }`}
          >
            <p className="font-semibold text-[var(--px-ink)]">{label}</p>
            <DsButton size="sm" variant="secondary" className="mt-2">กดเพื่อทดสอบ Press</DsButton>
          </div>
        ))}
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
        action={<DsButton variant="primary" className="min-h-9 px-3 py-1.5 text-xs">ทดลองวิเคราะห์</DsButton>}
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
      <p className="font-mono text-[var(--px-active-text)]">import &#123; DsButton, DsDialog, DsProductThumbnail, MediaSlot &#125; from &quot;@/ui&quot;;</p>
      <p>• <strong>PRODUCTION:</strong> Used in live F01–F10 routes · <strong>READY_FOR_REUSE:</strong> Verified reusable primitives in `src/ui` · <strong>SPECIFIED:</strong> Deferred to M5 media or future scope.</p>
    </DsCard>
  );
}
