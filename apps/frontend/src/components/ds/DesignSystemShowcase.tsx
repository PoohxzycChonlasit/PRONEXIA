"use client";

import { useRef, useState } from "react";
import { DsBadge, DsButton, DsInput, DsKpiCard, DsNotice, DsSelect, type DsTone } from "./primitives";
import { DsFinancialBarTexture } from "./DsFinancialBarTexture";

const FOUNDATION_SWATCHES = [
  { name: "Graphite", token: "--px-graphite", role: "แกนแบรนด์และปุ่มหลัก" },
  { name: "Citron", token: "--px-citron", role: "จุดเน้นและโฟกัส" },
  { name: "Citron hover", token: "--px-citron-hover", role: "สถานะ hover ที่ยังอ่านด้วยข้อความ Graphite" },
  { name: "Canvas", token: "--px-canvas", role: "พื้นหลังแอป" },
  { name: "Surface", token: "--px-surface", role: "พื้นผิวเนื้อหา" },
  { name: "Raised surface", token: "--px-surface-raised", role: "พื้นผิวยกระดับและ hover" },
  { name: "Border", token: "--px-border", role: "เส้นแบ่งและขอบควบคุม" },
  { name: "Ink", token: "--px-ink", role: "ข้อความหลัก" },
  { name: "Text", token: "--px-text", role: "ข้อความรอง" },
  { name: "Muted", token: "--px-muted", role: "คำอธิบายและเมตาดาทา" },
  { name: "Forest", token: "--px-forest", role: "สีสนับสนุนของแบรนด์" },
  { name: "Focus", token: "--px-focus", role: "วงแหวนโฟกัสคีย์บอร์ด" },
];

const SEMANTIC_PAIRS: {
  name: string;
  accent: string;
  text: string;
  surface: string;
  tone: DsTone;
  role: string;
}[] = [
  { name: "รายรับ · Revenue", accent: "--px-revenue", text: "--px-revenue-text", surface: "--px-revenue-surface", tone: "revenue", role: "ยอดขายและรายรับ" },
  { name: "กำไร · Profit", accent: "--px-profit", text: "--px-profit-text", surface: "--px-profit-surface", tone: "profit", role: "กำไรขั้นต้น ไม่ได้แปลว่าผลต่างเป็นบวกเสมอ" },
  { name: "ต้นทุน · Cost", accent: "--px-cost", text: "--px-cost-text", surface: "--px-cost-surface", tone: "cost", role: "ต้นทุนขายและรายการต้นทุน" },
  { name: "สต็อก · Inventory", accent: "--px-inventory", text: "--px-inventory-text", surface: "--px-inventory-surface", tone: "inventory", role: "จำนวนคงเหลือและข้อจำกัดสต็อก" },
  { name: "ติดลบ · Negative", accent: "--px-negative", text: "--px-negative-text", surface: "--px-negative-surface", tone: "negative", role: "ผลขาดทุนหรือผลต่างติดลบ" },
  { name: "ไม่ทราบ · Unknown", accent: "--px-unknown", text: "--px-unknown-text", surface: "--px-unknown-surface", tone: "unknown", role: "ข้อมูลที่ยังระบุไม่ได้" },
];

const SHOWCASE_TABS = [
  { key: "tokens", label: "สีและตัวอักษร" },
  { key: "components", label: "ปุ่มและสถานะ" },
  { key: "studio", label: "หน้าวิเคราะห์ตัวอย่าง" },
] as const;

const SPACE_SCALE = [4, 8, 12, 16, 24, 32] as const;
const PANEL_CLASS = "rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)]";
const FIELD_PANEL_CLASS = "rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)]";

export function DesignSystemShowcase() {
  const [activeTab, setActiveTab] = useState<"tokens" | "components" | "studio">("tokens");
  const [costUnknown, setCostUnknown] = useState(false);
  const [samplePrice, setSamplePrice] = useState("2,000");
  const [sampleMode, setSampleMode] = useState("ANALYSIS");
  const [financialFocus, setFinancialFocus] = useState(true);
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <div className="min-h-screen bg-[var(--px-canvas)] text-[var(--px-ink)]">
      <header className="border-b border-[var(--px-border)] bg-[var(--px-graphite)] text-[var(--px-ink)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex size-8 items-center justify-center rounded bg-[var(--px-citron)] text-xs font-bold text-[var(--px-graphite)]">
              PX
            </span>
            <div>
              <h1 className="text-base font-semibold tracking-tight">PRONEXIA · ชุดองค์ประกอบ</h1>
              <p className="text-xs text-[var(--px-muted)]">Graphite · Citron · Canvas · Forest</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="ส่วนของชุดองค์ประกอบ">
            {SHOWCASE_TABS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                aria-pressed={activeTab === key}
                onClick={() => setActiveTab(key)}
                className={
                  "min-h-10 rounded-md px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)] " +
                  (activeTab === key
                    ? "bg-[var(--px-citron)] text-[var(--px-graphite)] hover:bg-[var(--px-citron-hover)]"
                    : "text-[var(--px-text)] hover:bg-[var(--px-surface-raised)]")
                }
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-6">
        {activeTab === "tokens" ? (
          <>
            <section className="space-y-3" aria-labelledby="foundation-heading">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 id="foundation-heading" className="text-lg font-semibold">1. สีพื้นฐานและบทบาทของโทเคน</h2>
                  <p className="text-sm text-[var(--px-muted)]">ค่าถูกกำหนดครั้งเดียวใน globals.css และอ่านผ่าน CSS variables</p>
                </div>
                <DsBadge tone="forest">Foundation</DsBadge>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {FOUNDATION_SWATCHES.map((swatch) => (
                  <article key={swatch.token} className={"overflow-hidden " + PANEL_CLASS}>
                    <div
                      aria-hidden="true"
                      className="h-12 w-full border-b border-[var(--px-border)]"
                      style={{ backgroundColor: "var(" + swatch.token + ")" }}
                    />
                    <div className="p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold">{swatch.name}</span>
                        <code className="break-all text-right text-xs text-[var(--px-muted)]">var({swatch.token})</code>
                      </div>
                      <p className="mt-1 text-xs text-[var(--px-text)]">{swatch.role}</p>
                    </div>
                  </article>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {SEMANTIC_PAIRS.map((pair) => (
                  <article key={pair.name} className={"space-y-3 p-3 " + PANEL_CLASS}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold">{pair.name}</h3>
                        <p className="mt-1 text-xs text-[var(--px-muted)]">{pair.role}</p>
                      </div>
                      <DsBadge tone={pair.tone}>Metric</DsBadge>
                    </div>
                    <div
                      className="rounded border px-3 py-2 text-sm font-semibold"
                      style={{
                        backgroundColor: "var(" + pair.surface + ")",
                        borderColor: "var(" + pair.accent + ")",
                        color: "var(" + pair.text + ")",
                      }}
                    >
                      ข้อความตัวอย่าง · Aa 123
                    </div>
                    <p className="break-words text-xs text-[var(--px-muted)]">
                      ข้อความ <code>{pair.text}</code> บนพื้น <code>{pair.surface}</code>
                    </p>
                  </article>
                ))}
              </div>
            </section>

            <section className={"space-y-3 p-5 " + PANEL_CLASS} aria-labelledby="type-heading">
              <h2 id="type-heading" className="text-lg font-semibold">2. ตัวอักษรและระยะห่าง</h2>
              <div className="space-y-2 border-b border-[var(--px-border)] pb-4">
                <p className="text-2xl font-semibold tracking-tight">หัวเรื่อง / ตัวเลขสำคัญ</p>
                <p className="text-lg font-semibold">หัวข้อส่วน / ลำดับข้อมูลชัดเจน</p>
                <p className="text-sm text-[var(--px-text)]">ข้อความหลัก · อ่านค่าร้านค้าและผลทางการเงินได้ชัด</p>
                <p className="text-xs text-[var(--px-muted)]">คำอธิบาย · หน่วย ข้อจำกัด และอัตราส่วนที่แน่นอน</p>
                <p className="text-xs text-[var(--px-muted)]">ฟอนต์ไทยใช้ Anuphan, Noto Sans Thai, Leelawadee UI และ Tahoma แบบ local fallback</p>
              </div>
              <div className="flex flex-wrap items-end gap-4 pt-2">
                {SPACE_SCALE.map((px) => (
                  <div key={px} className="flex flex-col items-center gap-1">
                    <div className="rounded bg-[var(--px-forest)]" style={{ width: px, height: px }} />
                    <span className="text-xs text-[var(--px-muted)]">{px}px</span>
                  </div>
                ))}
              </div>
            </section>
          </>
        ) : null}

        {activeTab === "components" ? (
          <>
            <section className="grid gap-6 md:grid-cols-2">
              <div className={"space-y-4 p-5 " + PANEL_CLASS}>
                <h2 className="text-lg font-semibold">3. ปุ่มและตัวควบคุม</h2>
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
                  name="samplePrice"
                  autoComplete="off"
                  label="ราคาขายต่อหน่วย (บาท)"
                  type="text"
                  inputMode="decimal"
                  value={samplePrice}
                  onChange={(event) => setSamplePrice(event.target.value)}
                  hint="ข้อมูลตัวอย่างเพื่อแสดงสถานะช่องกรอก"
                />
                <DsSelect
                  id="ds-mode"
                  name="sampleMode"
                  autoComplete="off"
                  label="โหมดจำลอง"
                  value={sampleMode}
                  onChange={(event) => setSampleMode(event.target.value)}
                >
                  <option value="ANALYSIS">วิเคราะห์การเงิน</option>
                  <option value="COMPARISON">เปรียบเทียบสถานการณ์</option>
                  <option value="FEASIBILITY">ตรวจเป้าหมาย</option>
                </DsSelect>
                <label htmlFor="ds-cost-unknown" className="flex min-h-10 items-center gap-2 text-sm text-[var(--px-text)]">
                  <input
                    id="ds-cost-unknown"
                    name="costUnknown"
                    type="checkbox"
                    checked={costUnknown}
                    onChange={(event) => setCostUnknown(event.target.checked)}
                    className="size-4 accent-[var(--px-citron)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]"
                  />
                  ไม่ทราบต้นทุนต่อหน่วย
                </label>
              </div>

              <div className={"space-y-4 p-5 " + PANEL_CLASS}>
                <h2 className="text-lg font-semibold">4. ป้ายสถานะและคำอธิบาย</h2>
                <div className="flex flex-wrap gap-2">
                  <DsBadge tone="neutral">ทั่วไป</DsBadge>
                  <DsBadge tone="citron">ข้อมูลสังเคราะห์</DsBadge>
                  <DsBadge tone="forest">แบรนด์</DsBadge>
                  <DsBadge tone="revenue">รายรับ</DsBadge>
                  <DsBadge tone="profit">กำไร</DsBadge>
                  <DsBadge tone="cost">ต้นทุน</DsBadge>
                  <DsBadge tone="inventory">สต็อก</DsBadge>
                  <DsBadge tone="negative">ติดลบ</DsBadge>
                  <DsBadge tone="unknown">ไม่ทราบ</DsBadge>
                </div>
                <div className="space-y-3">
                  <DsButton variant="secondary" onClick={() => dialogRef.current?.showModal()}>
                    เปิดตัวอย่างกล่องยืนยัน
                  </DsButton>
                  <details className="rounded border border-[var(--px-border)] p-3">
                    <summary className="cursor-pointer text-sm text-[var(--px-text)] underline decoration-dashed underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
                      อ่านข้อจำกัดการคำนวณ
                    </summary>
                    <p className="mt-2 text-xs text-[var(--px-muted)]">
                      กำไรขั้นต้นไม่รวมค่าใช้จ่ายดำเนินงานและภาษีมูลค่าเพิ่ม
                    </p>
                  </details>
                </div>
                <dialog
                  ref={dialogRef}
                  aria-labelledby="dialog-preview-title"
                  className="m-auto w-[min(92vw,28rem)] max-w-none rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-0 text-[var(--px-ink)] shadow-xl backdrop:backdrop-blur-sm"
                >
                  <div className="p-5">
                    <h3 id="dialog-preview-title" className="text-base font-semibold">ตัวอย่างการยืนยัน</h3>
                    <p className="mt-2 text-sm text-[var(--px-text)]">
                      กล่องนี้ใช้ native dialog เพื่อสาธิตการยืนยันด้วยคีย์บอร์ด
                    </p>
                    <div className="mt-4 flex justify-end">
                      <DsButton variant="secondary" onClick={() => dialogRef.current?.close()}>
                        ปิด
                      </DsButton>
                    </div>
                  </div>
                </dialog>

                <h3 className="pt-2 text-sm font-semibold">8. สถานะระบบ</h3>
                <div className="space-y-2 text-xs">
                  <DsNotice tone="neutral" className="rounded border px-3 py-2">กำลังโหลด · กำลังประเมินแบบจำลอง…</DsNotice>
                  <div className="rounded border border-dashed border-[var(--px-border)] p-2.5 text-[var(--px-muted)]">
                    ว่าง · ใส่ข้อมูลหรือเลือกตัวอย่างสังเคราะห์
                  </div>
                  <DsNotice tone="danger" className="rounded border px-3 py-2">ข้อผิดพลาด · ค่าทศนิยมต้องไม่เกิน 2 ตำแหน่ง</DsNotice>
                </div>
              </div>
            </section>

            <section className={"space-y-3 p-5 " + PANEL_CLASS}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">6. การ์ดตัวชี้วัด ตาราง และแถบสัดส่วน · ข้อมูลสังเคราะห์</h2>
                <DsBadge tone="citron">ข้อมูลสังเคราะห์</DsBadge>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <DsKpiCard label="รายรับ" value="200,000.00 THB" subtext="100 หน่วย × 2,000 THB" accent="revenue" />
                <DsKpiCard label="ต้นทุนขาย" value="130,000.00 THB" subtext="100 หน่วย × 1,300 THB" accent="cost" />
                <DsKpiCard label="กำไรขั้นต้น" value="70,000.00 THB" subtext="ไม่รวม OPEX และ VAT" accent="profit" />
                <DsKpiCard label="อัตรากำไรขั้นต้น" value="35% (7/20)" subtext="อัตราส่วนที่แน่นอน" accent="neutral" />
              </div>
              <figure className="space-y-3 pt-2" aria-labelledby="showcase-financial-bar-caption">
                <figcaption id="showcase-financial-bar-caption" className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--px-text)]">
                  <span>สัดส่วนรายรับ · ตัวอย่างกรณีฐาน</span>
                  <DsButton
                    type="button"
                    variant="secondary"
                    aria-pressed={financialFocus}
                    onClick={() => setFinancialFocus((focus) => !focus)}
                    className="min-h-9 px-2.5 py-1 text-xs"
                  >
                    {financialFocus ? "เน้นแถบ" : "ลดการเน้นแถบ"}
                  </DsButton>
                </figcaption>
                <div className="flex items-center gap-3 text-xs">
                  <span className="w-20 shrink-0 text-[var(--px-text)]">฿200,000</span>
                  <div
                    role="img"
                    aria-label="รายรับ 200,000 บาท ประกอบด้วยต้นทุนขาย 130,000 บาท หรือ 65 เปอร์เซ็นต์ และกำไรขั้นต้น 70,000 บาท หรือ 35 เปอร์เซ็นต์"
                    className="relative isolate h-7 w-full overflow-hidden rounded-sm bg-[var(--px-surface-raised)]"
                  >
                    <div className="flex h-full w-full">
                      <span aria-hidden="true" className="h-full shrink-0 border-r-2 border-dashed border-[var(--px-graphite)]/70 bg-[var(--px-cost)]" style={{ width: "65%" }} />
                      <span aria-hidden="true" className="h-full shrink-0 bg-[var(--px-profit)]" style={{ width: "35%" }} />
                    </div>
                    <DsFinancialBarTexture id="showcase-baseline" costShare={65} grossProfitShare={35} selected={financialFocus} />
                  </div>
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--px-muted)]">
                  <span>ต้นทุนขาย ฿130,000 · 65%</span>
                  <span>กำไรขั้นต้น ฿70,000 · 35% (7/20)</span>
                </div>
                <p className="text-xs leading-5 text-[var(--px-muted)]">ลายเสริมอยู่บนแถบ Canvas ที่ซ่อนจากโปรแกรมอ่านหน้าจอ ส่วนค่าการเงินจริงอยู่ในข้อความและตาราง</p>
              </figure>
            </section>
          </>
        ) : null}

        {activeTab === "studio" ? (
          <section className={"space-y-4 p-5 " + PANEL_CLASS}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--px-border)] pb-3">
              <div>
                <h2 className="text-lg font-semibold">10. ตัวอย่างหน้าวิเคราะห์</h2>
                <p className="text-xs text-[var(--px-muted)]">พื้นที่สองคอลัมน์ · เสื้อฮู้ดตัวอย่าง · ข้อมูลสังเคราะห์</p>
              </div>
              <DsBadge tone="citron">ข้อมูลสังเคราะห์</DsBadge>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              <div className={"space-y-3 p-4 " + FIELD_PANEL_CLASS}>
                <DsInput id="prev-price" name="previewPrice" autoComplete="off" label="ราคาขายต่อหน่วย (บาท)" defaultValue="2000" />
                <DsInput id="prev-cost" name="previewCost" autoComplete="off" label="ต้นทุนต่อหน่วย (บาท)" defaultValue="1300" />
                <DsInput id="prev-qty" name="previewQuantity" autoComplete="off" label="จำนวนขายที่สมมติ" defaultValue="100" />
                <DsButton variant="citron" className="w-full" disabled aria-describedby="preview-disabled-note">
                  ประเมินสถานการณ์
                </DsButton>
                <p id="preview-disabled-note" className="text-xs text-[var(--px-muted)]">
                  ปุ่มปิดใช้งาน · หน้านี้เป็นตัวอย่างหน้าจอ ไม่มีการคำนวณหรือบันทึก
                </p>
              </div>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <DsKpiCard label="รายรับ" value="200,000.00 THB" accent="revenue" />
                  <DsKpiCard label="กำไรขั้นต้น" value="70,000.00 THB" accent="profit" />
                </div>
                <div className={"p-3 text-xs text-[var(--px-text)] " + FIELD_PANEL_CLASS}>
                  <p className="font-semibold text-[var(--px-ink)]">7. สมมติฐานการจำลอง</p>
                  <p className="mt-1">จำนวนขายเป็นค่าที่ผู้ใช้สมมติ ไม่ใช่การคาดการณ์อุปสงค์</p>
                </div>
              </div>
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
