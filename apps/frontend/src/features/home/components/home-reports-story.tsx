import Link from "next/link";
import { MediaSlot } from "../../../ui";

export function HomeReportsStory() {
  return (
    <section className="grid gap-6 border-t border-white/15 py-10 sm:py-14 md:grid-cols-[minmax(0,1fr)_minmax(16rem,0.85fr)] md:items-center md:gap-10" aria-labelledby="reports-story-title">
      <div>
        <p className="home-eyebrow">03 / ทบทวนภายหลัง</p>
        <h2 id="reports-story-title" className="mt-3 max-w-2xl text-2xl font-semibold tracking-tight text-[var(--px-ink)] sm:text-3xl">
          เก็บภาพการตัดสินใจไว้กลับมาดู
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--px-text)] sm:text-base">
          รายงานที่บันทึกเก็บข้อมูลตั้งต้นและผล ณ เวลานั้น คุณเปิดดูรายละเอียดหรือใช้ข้อมูลเดิมเริ่มร่างกรณีใหม่ได้
        </p>
        <div className="mt-5 flex flex-col items-start gap-3 border-l-2 border-[var(--px-citron)] pl-5">
          <p className="text-sm leading-6 text-[var(--px-muted)]">ทุกค่าเป็นข้อมูลสังเคราะห์ · ระบบคำนวณตามเงื่อนไขที่ระบุ · ไม่ใช่การพยากรณ์</p>
          <Link href="/reports" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--px-citron)] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
            เปิดรายงาน <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </div>
      <MediaSlot
        assetId="HOME-REPORTS-MOCK"
        label="PRODUCT MOCKUP"
        ratioLabel="16:10 · Report Snapshot Artwork"
        layerLabel="z-10 Foreground Mockup"
        tone="dark"
        className="aspect-[16/10] w-full"
      />
    </section>
  );
}
