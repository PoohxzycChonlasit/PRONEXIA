"use client";

import Link from "next/link";
import { MediaSlot } from "../../../ui";

const CORE_FEATURES = [
  {
    tag: "01 · ENGINE",
    title: "Exact BigInt Satang Engine",
    desc: "คำนวณทุกตัวเลขทางการเงินด้วยจำนวนเต็มระดับสตางค์และเศษส่วนแม่นยำ 100% ไม่มีปัญหา Floating-point ปัดเศษคลาดเคลื่อน",
    accent: "var(--px-revenue)",
    href: "/decision-lab",
    cta: "ทดลองคำนวณ",
  },
  {
    tag: "02 · DECISION LAB",
    title: "5 โหมดจำลองทางเลือกครบวงจร",
    desc: "วิเคราะห์การเงิน · เปรียบเทียบโปรโมชัน · ประเมินช่วงจำนวนขาย · หาราคาขั้นต่ำตามเป้า · วิเคราะห์ความอ่อนไหว (Sensitivity)",
    accent: "var(--px-profit)",
    href: "/decision-lab",
    cta: "เปิด Decision Lab",
  },
  {
    tag: "03 · CATALOG ANALYTICS",
    title: "คลังสินค้าพร้อมกราฟวิเคราะห์",
    desc: "จัดการราคาและต้นทุนสินค้า ดูกราฟ Donut ความครบถ้วน กราฟแบ่งหมวดหมู่ และแผนภาพกระจายราคาขายเทียบต้นทุนในคลิกเดียว",
    accent: "var(--px-inventory)",
    href: "/products",
    cta: "ดูคลังสินค้า",
  },
  {
    tag: "04 · REPORTS",
    title: "รายงานภาพบันทึกถาวร (Immutable)",
    desc: "บันทึกผลการวิเคราะห์พร้อมกราฟครบทั้ง 5 โหมด ไม่ถูกคำนวณย้อนหลังเมื่อราคาเปลี่ยน และดึงกลับมาใช้เป็นร่างใหม่ได้ทันที",
    accent: "var(--px-cost)",
    href: "/reports",
    cta: "เปิดหน้ารายงาน",
  },
];

const FUTURE_ROADMAP = [
  {
    phase: "UPCOMING · Q2",
    title: "POS & Multi-Store Connectors",
    desc: "เชื่อมต่อข้อมูลยอดขายจริงและสต็อกคงคลังจากหน้าร้านหลายสาขาเข้าสู่แบบจำลองโดยตรง",
    color: "var(--px-revenue)",
  },
  {
    phase: "UPCOMING · Q3",
    title: "Automated Margin Guardrails",
    desc: "ระบบแจ้งเตือนอัตโนมัติเมื่อโปรโมชันหรือต้นทุนที่เปลี่ยนไปทำให้มาร์จินต่ำกว่าเกณฑ์ปลอดภัย",
    color: "var(--px-citron)",
  },
  {
    phase: "UPCOMING · Q4",
    title: "Team Workspaces & Approval Flows",
    desc: "พื้นที่ทำงานร่วมกันสำหรับทีมจัดซื้อและการตลาด พร้อมระบบอนุมัติราคาและบันทึกประวัติการตัดสินใจ",
    color: "var(--px-inventory)",
  },
];

export function HomeRoadmapBento() {
  return (
    <div className="space-y-16 py-10 sm:py-16">
      {/* Core Capabilities Bento Grid */}
      <section aria-labelledby="home-bento-title">
        <div className="mb-8 max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--px-citron)]">
            02 / ฟีเจอร์หลักที่พร้อมใช้งาน
          </p>
          <h2 id="home-bento-title" className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-4xl">
            ครบทุกเครื่องมือสำหรับตัดสินใจราคาและกำไร
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {CORE_FEATURES.map((item) => (
            <div
              key={item.title}
              className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.04)_0%,rgba(255,255,255,0.015)_100%)] p-6 backdrop-blur-md transition hover:border-white/25"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full opacity-15 blur-2xl transition group-hover:opacity-30"
                style={{ backgroundColor: item.accent }}
              />
              <span
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/40 px-3 py-1 font-mono text-[11px] font-semibold"
                style={{ color: item.accent }}
              >
                <span className="inline-block size-1.5 rounded-full" style={{ backgroundColor: item.accent }} />
                {item.tag}
              </span>
              <h3 className="mt-4 text-xl font-semibold text-white">{item.title}</h3>
              <p className="mt-2.5 text-sm leading-6 text-white/65">{item.desc}</p>
              <Link
                href={item.href}
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 transition hover:text-[var(--px-citron)]"
              >
                {item.cta} <span aria-hidden="true">→</span>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Restored Media & Video Mockup Showcase */}
      <section aria-labelledby="home-media-title">
        <div className="mb-6 max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--px-revenue-text)]">
            MEDIA & VISUAL MOCKUP SLOTS
          </p>
          <h2 id="home-media-title" className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            พื้นที่รองรับภาพสินค้าและวิดีโอสาธิตระบบ
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <MediaSlot
            assetId="HOME-PRODUCT-VIDEO"
            label="HERO MOTION VIDEO"
            ratioLabel="16:9 · Interactive Workspace Reel"
            layerLabel="Media Slot 01"
            tone="dark"
            className="aspect-video"
          />
          <MediaSlot
            assetId="HOME-RETAIL-EDITORIAL"
            label="RETAIL EDITORIAL IMAGE"
            ratioLabel="16:9 · Brand & Storefront Photography"
            layerLabel="Media Slot 02"
            tone="dark"
            className="aspect-video"
          />
        </div>
      </section>

      {/* Future Roadmap */}
      <section aria-labelledby="home-roadmap-title">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--px-inventory-text)]">
              03 / แผนพัฒนาในอนาคต (ROADMAP)
            </p>
            <h2 id="home-roadmap-title" className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              ก้าวต่อไปของ PRONEXIA
            </h2>
          </div>
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-white/60">
            ฟีเจอร์ในแผนพัฒนา · ยังไม่เปิดใช้งานในเวอร์ชันนี้
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {FUTURE_ROADMAP.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-5 transition hover:border-white/30"
            >
              <span className="font-mono text-[11px] font-semibold" style={{ color: item.color }}>
                {item.phase}
              </span>
              <h3 className="mt-2.5 text-base font-semibold text-white">{item.title}</h3>
              <p className="mt-2 text-xs leading-6 text-white/60">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-white/15 bg-[linear-gradient(135deg,rgba(168,85,247,0.16)_0%,rgba(12,13,17,0.95)_48%,rgba(56,189,248,0.14)_100%)] p-8 text-center sm:p-12">
        <h2 className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
          พร้อมจำลองการตัดสินใจทางธุรกิจของคุณหรือยัง?
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-white/70">
          เริ่มต้นจากสินค้าจริงในคลังหรือข้อมูลสาธิต แล้วเปรียบเทียบกำไรขั้นต้นและมาร์จินได้ทันทีโดยไม่ต้องติดตั้งอะไรเพิ่ม
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/decision-lab"
            className="inline-flex items-center gap-2 rounded-full bg-[var(--px-citron)] px-6 py-3 text-sm font-bold text-[#07080a] shadow-[0_0_28px_rgba(217,249,157,0.3)] transition hover:scale-[1.02]"
          >
            เข้าสู่ Decision Lab <span aria-hidden="true">›</span>
          </Link>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.05] px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/[0.1]"
          >
            จัดการคลังสินค้า
          </Link>
        </div>
      </section>
    </div>
  );
}
