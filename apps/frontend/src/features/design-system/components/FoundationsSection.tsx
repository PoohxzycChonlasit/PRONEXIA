"use client";

import { DsBadge, type DsTone } from "../../../ui";
import { useAppLocale } from "../../../lib/app-locale";

const FOUNDATION_SWATCHES: Array<{
  name: string;
  token?: string;
  color?: string;
  valueTh: string;
  valueEn: string;
  roleTh: string;
  roleEn: string;
}> = [
  { name: "Canvas", token: "--px-canvas", valueTh: "ตามธีม", valueEn: "Theme-aware", roleTh: "พื้นหลังหลักของ Workspace (Light / Dark)", roleEn: "Primary Workspace background (Light / Dark)" },
  { name: "Surface", token: "--px-surface", valueTh: "ตามธีม", valueEn: "Theme-aware", roleTh: "พื้นผิวการ์ด ตาราง และแถบควบคุม", roleEn: "Card, table, and control bar surfaces" },
  { name: "Elevated", token: "--px-surface-raised", valueTh: "ตามธีม", valueEn: "Theme-aware", roleTh: "พื้นผิวยกระดับและช่องกรอกข้อมูล", roleEn: "Elevated surfaces and input fields" },
  { name: "Border", token: "--px-border", valueTh: "ตามธีม", valueEn: "Theme-aware", roleTh: "เส้นแบ่งโครงสร้างหลัก", roleEn: "Primary structural dividers" },
  { name: "Ink", token: "--px-ink", valueTh: "ตามธีม", valueEn: "Theme-aware", roleTh: "ข้อความหลักและหัวข้อ", roleEn: "Primary text and headings" },
  { name: "Muted", token: "--px-muted", valueTh: "ตามธีม", valueEn: "Theme-aware", roleTh: "คำอธิบายและเมตาดาทา", roleEn: "Descriptions and metadata" },
  { name: "Brand / Primary", token: "--px-brand-green", valueTh: "#2E5C47", valueEn: "#2E5C47", roleTh: "สีแบรนด์และปุ่มหลักร่วมของ Home และ Workspace", roleEn: "Shared brand and primary button color across Home and Workspace" },
  { name: "Dark contrast accent", token: "--px-citron", valueTh: "#D8F675", valueEn: "#D8F675", roleTh: "สีโฟกัสและสถานะที่เลือกในธีมมืด รวมถึงข้อความบน media overlay มืด ไม่ใช่สีการเงินหรือสีปุ่มหลัก", roleEn: "Focus and selected-state accent in dark theme, plus text on dark media overlays — not for financial metrics or primary buttons" },
];

const SEMANTIC_PAIRS: Array<{
  nameTh: string;
  nameEn: string;
  accent: string;
  text: string;
  surface: string;
  tone: DsTone;
  roleTh: string;
  roleEn: string;
  markHex: string;
}> = [
  { nameTh: "รายรับ · Revenue", nameEn: "Revenue", accent: "--px-revenue", text: "--px-revenue-text", surface: "--px-revenue-surface", tone: "revenue", roleTh: "ยอดขายและรายรับ", roleEn: "Sales and revenue", markHex: "#1FB8F9" },
  { nameTh: "กำไร · Profit", nameEn: "Profit", accent: "--px-profit", text: "--px-profit-text", surface: "--px-profit-surface", tone: "profit", roleTh: "กำไรขั้นต้น (แยกความหมายจากผลต่างบวก/ลบ)", roleEn: "Gross profit (distinct from positive/negative deltas)", markHex: "#22C55E" },
  { nameTh: "ต้นทุน · Cost", nameEn: "Cost", accent: "--px-cost", text: "--px-cost-text", surface: "--px-cost-surface", tone: "cost", roleTh: "ต้นทุนขายและรายการต้นทุน", roleEn: "Cost of goods sold and cost items", markHex: "#F9851F" },
  { nameTh: "สต็อก · Inventory", nameEn: "Inventory", accent: "--px-inventory", text: "--px-inventory-text", surface: "--px-inventory-surface", tone: "inventory", roleTh: "จำนวนคงเหลือและข้อจำกัดสต็อก", roleEn: "Remaining stock and inventory constraints", markHex: "#7127F1" },
  { nameTh: "ติดลบ · Negative", nameEn: "Negative", accent: "--px-negative", text: "--px-negative-text", surface: "--px-negative-surface", tone: "negative", roleTh: "ผลขาดทุนหรือผลต่างติดลบ", roleEn: "Losses or negative deltas", markHex: "#F42547" },
  { nameTh: "ไม่ทราบ · Unknown", nameEn: "Unknown", accent: "--px-unknown", text: "--px-unknown-text", surface: "--px-unknown-surface", tone: "unknown", roleTh: "ข้อมูลที่ยังระบุไม่ได้ (ไม่เท่ากับศูนย์)", roleEn: "Indeterminate or missing data (distinct from zero)", markHex: "—" },
];

export function FoundationsSection() {
  const { isTh } = useAppLocale();
  return (
    <div className="space-y-8">
      <section className="space-y-3" aria-labelledby="ds-foundations-heading">
        <h2 id="ds-foundations-heading" className="text-lg font-semibold text-[var(--px-ink)]">
          {isTh ? "1. สีหลักของแบรนด์และพื้นผิว (Brand & Surface Tokens)" : "1. Brand & Surface Tokens"}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FOUNDATION_SWATCHES.map((item) => (
            <div
              key={item.token}
              className="flex items-center gap-3 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-3"
            >
              <span
                className="size-10 shrink-0 rounded-md border border-[var(--px-border)]"
                style={{ backgroundColor: item.color ?? `var(${item.token})` }}
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--px-ink)]">
                  {item.name} <span className="font-mono text-xs text-[var(--px-muted)]">{isTh ? item.valueTh : item.valueEn}</span>
                </p>
                <p className="text-xs text-[var(--px-muted)]">{isTh ? item.roleTh : item.roleEn}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="ds-semantic-heading">
        <h2 id="ds-semantic-heading" className="text-lg font-semibold text-[var(--px-ink)]">
          {isTh ? "2. สีเชิงความหมายทางการเงิน (Financial Semantic Tokens)" : "2. Financial Semantic Tokens"}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SEMANTIC_PAIRS.map((pair) => (
            <div
              key={pair.nameTh}
              className="rounded-lg border border-[var(--px-border)] p-3.5"
              style={{ backgroundColor: `var(${pair.surface})` }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold" style={{ color: `var(${pair.text})` }}>
                  {isTh ? pair.nameTh : pair.nameEn}
                </span>
                <DsBadge tone={pair.tone}>{pair.tone}</DsBadge>
              </div>
              <p className="mt-1.5 text-xs text-[var(--px-text)]">{isTh ? pair.roleTh : pair.roleEn}</p>
              <p className="mt-1 font-mono text-[11px] text-[var(--px-muted)]">
                {isTh
                  ? `สีเครื่องหมาย: ${pair.markHex} · ข้อความใช้สีที่ปรับคอนทราสต์ตามธีม`
                  : `Mark hex: ${pair.markHex} · Text uses theme-adapted contrast`}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-5">
        <h2 className="text-lg font-semibold text-[var(--px-ink)]">
          {isTh
            ? "3. ตัวอักษรและตัวเลขตาราง (Self-Hosted Anuphan + Tabular Numerals)"
            : "3. Typography & Tabular Numerals (Self-Hosted Anuphan)"}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium text-[var(--px-muted)]">Heading &amp; Thai Readability</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-[var(--px-ink)]">
              {isTh ? "ลองทางราคาก่อนลงมือจริง" : "Test pricing options before you act"}
            </p>
            <p className="mt-1 text-sm text-[var(--px-text)]">
              {isTh
                ? "รองรับวรรณยุกต์ไทยและตัวเลขตาราง (tnum) โดยไม่เรียกฟอนต์จากภายนอก"
                : "Supports Thai diacritics and tabular numerals (tnum) without external font requests"}
            </p>
          </div>
          <div className="rounded-lg bg-[var(--px-surface-raised)] p-3.5 font-mono text-sm">
            <p className="px-metric-num text-[var(--px-ink)]">200,000.00 THB</p>
            <p className="px-metric-num text-[var(--px-profit-text)]">+70,000.00 THB (7/20)</p>
            <p className="px-metric-num text-[var(--px-negative-text)]">-10,000.00 THB (-65/9 pp)</p>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-5">
        <h2 className="text-lg font-semibold text-[var(--px-ink)]">
          {isTh
            ? "4. สเกลระยะห่าง มุมโค้ง ลำดับชั้น และเบรกพอยต์ (Spacing, Radius, Z-Index & Breakpoints)"
            : "4. Spacing, Radius, Z-Index & Breakpoints"}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3 text-xs text-[var(--px-text)]">
          <div className="rounded-lg bg-[var(--px-surface-raised)] p-3 font-mono">
            <p className="font-semibold text-[var(--px-ink)]">Spacing &amp; Radius</p>
            <p className="mt-1 text-[var(--px-muted)]">--px-space-1..16 (4px–64px)</p>
            <p className="text-[var(--px-muted)]">--px-radius-control: 0.55rem</p>
            <p className="text-[var(--px-muted)]">--px-radius-panel: 1rem</p>
          </div>
          <div className="rounded-lg bg-[var(--px-surface-raised)] p-3 font-mono">
            <p className="font-semibold text-[var(--px-ink)]">Z-Index Layers</p>
            <p className="mt-1 text-[var(--px-muted)]">z-0: Full-bleed BG</p>
            <p className="text-[var(--px-muted)]">z-10: Hero FG / Cascade</p>
            <p className="text-[var(--px-muted)]">z-20..50: Glass Nav / Menus / Dialogs</p>
          </div>
          <div className="rounded-lg bg-[var(--px-surface-raised)] p-3 font-mono">
            <p className="font-semibold text-[var(--px-ink)]">Verified Viewports</p>
            <p className="mt-1 text-[var(--px-muted)]">320 · 390 · 768 px</p>
            <p className="text-[var(--px-muted)]">1024 · 1440 · 1920 px</p>
          </div>
        </div>
      </section>
    </div>
  );
}
