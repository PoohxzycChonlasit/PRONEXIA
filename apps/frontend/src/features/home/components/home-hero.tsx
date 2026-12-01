import Link from "next/link";
import { MediaSlot } from "../../../ui";

export function HomeHero() {
  return (
    <section
      className="relative z-10 mx-auto grid w-full max-w-[90rem] min-w-0 gap-[clamp(1.5rem,3vw,3rem)] px-4 py-[clamp(2rem,5vw,4.5rem)] sm:px-6 lg:px-10 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] xl:items-center"
      aria-labelledby="home-title"
    >
      <div className="min-w-0">
        <p className="home-eyebrow">RETAIL DECISION INTELLIGENCE / THAILAND</p>
        <p className="mt-4 text-sm font-semibold text-[var(--px-citron)]">แพลตฟอร์มวิเคราะห์การตัดสินใจสำหรับธุรกิจค้าปลีก</p>
        <h1 id="home-title" className="home-display mt-3 max-w-3xl font-semibold tracking-tight text-[var(--px-ink)]">
          ลองทางราคา<br className="hidden sm:block" />ก่อนลงมือจริง
        </h1>
        <p className="mt-5 max-w-xl text-base leading-7 text-[var(--px-text)] sm:text-lg sm:leading-8">
          เปรียบเทียบผลต่อรายรับ กำไรขั้นต้น และเป้าหมาย จากตัวเลขที่คุณระบุ
        </p>
        <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--px-muted)]">
          จำนวนขายเป็นสมมติฐานของแต่ละกรณี ไม่ใช่ยอดขายคาดการณ์
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            href="/decision-lab"
            data-primary-cta="true"
            className="inline-flex min-h-12 items-center justify-center rounded-lg bg-[var(--px-citron)] px-6 py-3 text-sm font-bold text-[var(--px-graphite)] transition-colors hover:bg-[var(--px-citron-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]"
          >
            ทดลองวิเคราะห์
          </Link>
          <Link
            href="/products"
            className="inline-flex min-h-12 items-center justify-center rounded-lg border border-white/30 px-5 py-3 text-sm font-semibold text-[var(--px-ink)] transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]"
          >
            คลังสินค้า
          </Link>
          <Link
            href="/reports"
            className="inline-flex min-h-12 items-center justify-center rounded-lg border border-white/30 px-5 py-3 text-sm font-semibold text-[var(--px-ink)] transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]"
          >
            ดูรายงานที่บันทึก
          </Link>
        </div>
      </div>

      <div className="px-settle relative z-10 mx-auto w-full max-w-2xl min-w-0 xl:mx-0">
        <MediaSlot
          assetId="HOME-HERO-FG"
          label="FOREGROUND PRODUCT RENDER"
          ratioLabel="16:10 · Transparent WebP/PNG"
          layerLabel="z-10 Foreground"
          tone="transparent"
          className="aspect-[16/10] w-full"
        />
      </div>
    </section>
  );
}
