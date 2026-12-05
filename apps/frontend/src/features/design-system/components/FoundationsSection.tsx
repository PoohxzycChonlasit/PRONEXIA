"use client";

import { DsBadge, type DsTone } from "../../../ui";
import { HOME_FINANCIAL_COLORS } from "../../../components/material/financial-colors";

const FOUNDATION_SWATCHES: Array<{ name: string; token?: string; color?: string; value: string; role: string }> = [
  { name: "Canvas", token: "--px-canvas", value: "ตามธีม", role: "พื้นหลังหลักของ Workspace (Light / Dark)" },
  { name: "Surface", token: "--px-surface", value: "ตามธีม", role: "พื้นผิวการ์ด ตาราง และแถบควบคุม" },
  { name: "Elevated", token: "--px-surface-raised", value: "ตามธีม", role: "พื้นผิวยกระดับและช่องกรอกข้อมูล" },
  { name: "Border", token: "--px-border", value: "ตามธีม", role: "เส้นแบ่งโครงสร้างหลัก" },
  { name: "Ink", token: "--px-ink", value: "ตามธีม", role: "ข้อความหลักและหัวข้อ" },
  { name: "Muted", token: "--px-muted", value: "ตามธีม", role: "คำอธิบายและเมตาดาทา" },
  { name: "Citron", token: "--px-citron", value: "#D8F675", role: "สีเน้นร่วม ใช้ข้อความที่ผ่านคอนทราสต์ตามธีม" },
  { name: "Home Green", color: HOME_FINANCIAL_COLORS.brand, value: HOME_FINANCIAL_COLORS.brand, role: "สีแบรนด์ของ Home แยกจากสีสถานะกำไร" },
];

const SEMANTIC_PAIRS: Array<{
  name: string;
  accent: string;
  text: string;
  surface: string;
  tone: DsTone;
  role: string;
  markHex: string;
}> = [
  { name: "รายรับ · Revenue", accent: "--px-revenue", text: "--px-revenue-text", surface: "--px-revenue-surface", tone: "revenue", role: "ยอดขายและรายรับ", markHex: "#1FB8F9" },
  { name: "กำไร · Profit", accent: "--px-profit", text: "--px-profit-text", surface: "--px-profit-surface", tone: "profit", role: "กำไรขั้นต้น (แยกความหมายจากผลต่างบวก/ลบ)", markHex: "#22C55E" },
  { name: "ต้นทุน · Cost", accent: "--px-cost", text: "--px-cost-text", surface: "--px-cost-surface", tone: "cost", role: "ต้นทุนขายและรายการต้นทุน", markHex: "#F9851F" },
  { name: "สต็อก · Inventory", accent: "--px-inventory", text: "--px-inventory-text", surface: "--px-inventory-surface", tone: "inventory", role: "จำนวนคงเหลือและข้อจำกัดสต็อก", markHex: "#7127F1" },
  { name: "ติดลบ · Negative", accent: "--px-negative", text: "--px-negative-text", surface: "--px-negative-surface", tone: "negative", role: "ผลขาดทุนหรือผลต่างติดลบ", markHex: "#F42547" },
  { name: "ไม่ทราบ · Unknown", accent: "--px-unknown", text: "--px-unknown-text", surface: "--px-unknown-surface", tone: "unknown", role: "ข้อมูลที่ยังระบุไม่ได้ (ไม่เท่ากับศูนย์)", markHex: "—" },
];

export function FoundationsSection() {
  return (
    <div className="space-y-8">
      <section className="space-y-3" aria-labelledby="ds-foundations-heading">
        <h2 id="ds-foundations-heading" className="text-lg font-semibold text-[var(--px-ink)]">
          1. สีหลักของแบรนด์และพื้นผิว (Brand &amp; Surface Tokens)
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
                  {item.name} <span className="font-mono text-xs text-[var(--px-muted)]">{item.value}</span>
                </p>
                <p className="text-xs text-[var(--px-muted)]">{item.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="ds-semantic-heading">
        <h2 id="ds-semantic-heading" className="text-lg font-semibold text-[var(--px-ink)]">
          2. สีเชิงความหมายทางการเงิน (Financial Semantic Tokens)
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SEMANTIC_PAIRS.map((pair) => (
            <div
              key={pair.name}
              className="rounded-lg border border-[var(--px-border)] p-3.5"
              style={{ backgroundColor: `var(${pair.surface})` }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold" style={{ color: `var(${pair.text})` }}>
                  {pair.name}
                </span>
                <DsBadge tone={pair.tone}>{pair.tone}</DsBadge>
              </div>
              <p className="mt-1.5 text-xs text-[var(--px-text)]">{pair.role}</p>
              <p className="mt-1 font-mono text-[11px] text-[var(--px-muted)]">สีเครื่องหมาย: {pair.markHex} · ข้อความใช้สีที่ปรับคอนทราสต์ตามธีม</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-5">
        <h2 className="text-lg font-semibold text-[var(--px-ink)]">
          3. ตัวอักษรและตัวเลขตาราง (Self-Hosted Anuphan + Tabular Numerals)
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium text-[var(--px-muted)]">Heading &amp; Thai Readability</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-[var(--px-ink)]">
              ลองทางราคาก่อนลงมือจริง
            </p>
            <p className="mt-1 text-sm text-[var(--px-text)]">
              รองรับวรรณยุกต์ไทยและตัวเลขตาราง (tnum) โดยไม่เรียกฟอนต์จากภายนอก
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
          4. สเกลระยะห่าง มุมโค้ง ลำดับชั้น และเบรกพอยต์ (Spacing, Radius, Z-Index &amp; Breakpoints)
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
