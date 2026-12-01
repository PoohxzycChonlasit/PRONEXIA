import Link from "next/link";
import { MediaSlot } from "../../../ui";

export function HomeCapabilities() {
  return (
    <section id="capabilities" className="border-t border-white/15 py-10 sm:py-14" aria-labelledby="capabilities-title">
      <div className="grid gap-6 md:grid-cols-[minmax(12rem,0.65fr)_minmax(0,1.35fr)] md:gap-10">
        <div className="space-y-4">
          <p className="home-eyebrow">02 / ตัดสินใจด้วยตัวเลข</p>
          <h2 id="capabilities-title" className="mt-3 max-w-sm text-2xl font-semibold tracking-tight text-[var(--px-ink)] sm:text-3xl">
            จากคำถาม<br />สู่ภาพที่เปรียบเทียบได้
          </h2>
          <MediaSlot
            assetId="HOME-EDITORIAL-01"
            label="RETAIL EDITORIAL IMAGE"
            ratioLabel="16:10 · Static Editorial"
            layerLabel="z-10 Editorial"
            tone="dark"
            className="aspect-[16/10] w-full"
          />
        </div>
        <ol className="grid gap-0 sm:grid-cols-3 sm:divide-x sm:divide-white/15">
          <li className="border-t border-white/15 py-4 sm:border-t-0 sm:px-5 sm:py-0 sm:first:pl-0">
            <p className="font-mono text-xs text-[var(--px-citron)]">01 / วิเคราะห์</p>
            <h3 className="mt-2 text-base font-semibold text-[var(--px-ink)]">เห็นเศรษฐศาสตร์ต่อชิ้น</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--px-muted)]">ตรวจรายรับ ต้นทุนขาย และกำไรขั้นต้นจากค่าที่ระบุ</p>
          </li>
          <li className="border-t border-white/15 py-4 sm:border-t-0 sm:px-5 sm:py-0">
            <p className="font-mono text-xs text-[var(--px-citron)]">02 / เปรียบเทียบ</p>
            <h3 className="mt-2 text-base font-semibold text-[var(--px-ink)]">ดูผลของอีกทางเลือก</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--px-muted)]">แยกการเปลี่ยนราคา จำนวนขาย และสต็อกให้ชัด</p>
          </li>
          <li className="border-t border-white/15 py-4 sm:border-t-0 sm:px-5 sm:py-0 sm:last:pr-0">
            <p className="font-mono text-xs text-[var(--px-citron)]">03 / ทดสอบเป้าหมาย</p>
            <h3 className="mt-2 text-base font-semibold text-[var(--px-ink)]">ตรวจช่วงที่เป็นไปได้</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--px-muted)]">พิจารณาเป้ากำไรภายใต้ข้อจำกัดที่ทราบ</p>
          </li>
        </ol>
      </div>
      <Link href="/decision-lab" className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--px-citron)] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
        เปิด Decision Lab <span aria-hidden="true">↗</span>
      </Link>
    </section>
  );
}
