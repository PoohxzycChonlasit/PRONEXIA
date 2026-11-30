import Link from "next/link";
import type { HomeProofMap } from "../model/home-presentation";
import { HomeDecisionMap } from "./home-decision-map";

type HomeHeroProps = { proof: HomeProofMap };

export function HomeHero({ proof }: HomeHeroProps) {
  return (
    <section className="grid min-w-0 gap-8 py-10 sm:py-14 xl:grid-cols-[minmax(0,0.9fr)_minmax(30rem,1.1fr)] xl:items-center xl:gap-12 xl:py-20" aria-labelledby="home-title">
      <div className="min-w-0">
        <p className="home-eyebrow">RETAIL DECISIONS / THAILAND</p>
        <p className="mt-5 text-sm font-semibold text-[var(--px-citron)]">ตัวอย่างสังเคราะห์ · Fashion &amp; Apparel</p>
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
          <Link href="/decision-lab" className="inline-flex min-h-12 items-center justify-center rounded-lg bg-[var(--px-citron)] px-5 py-3 text-sm font-bold text-[var(--px-graphite)] transition-colors hover:bg-[var(--px-citron-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
            ทดลองวิเคราะห์
          </Link>
          <Link href="/reports" className="inline-flex min-h-12 items-center justify-center rounded-lg border border-white/30 px-5 py-3 text-sm font-semibold text-[var(--px-ink)] transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
            ดูรายงานที่บันทึก
          </Link>
        </div>
      </div>

      <div className="min-w-0 border-y border-white/20 bg-[linear-gradient(140deg,rgba(216,246,117,0.06),transparent_48%)] px-4 py-5 sm:px-6 sm:py-7 lg:px-7">
        <HomeDecisionMap {...proof} />
      </div>
    </section>
  );
}
