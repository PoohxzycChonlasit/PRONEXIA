import Link from "next/link";

export function HomeHeader() {
  return (
    <div className="relative z-20 mx-auto w-full max-w-[90rem] px-4 pt-4 sm:px-6 lg:px-10">
      <header className="px-glass-nav flex min-h-14 flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2 sm:min-h-16 sm:px-5 sm:py-0">
        <Link href="/" aria-label="PRONEXIA หน้าแรก" aria-current="page" className="inline-flex min-h-11 items-center gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
          <span aria-hidden="true" className="grid size-8 place-items-center rounded-sm bg-[var(--px-citron)] font-bold text-[var(--px-graphite)]">P</span>
          <span className="font-bold tracking-[0.12em] text-[var(--px-citron)]">PRONEXIA</span>
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="เมนูหลัก">
          <Link href="/" aria-current="page" className="min-h-11 rounded-xl bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">หน้าแรก</Link>
          <Link href="/decision-lab" aria-label="วิเคราะห์" className="min-h-11 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[var(--px-text)] transition-colors hover:bg-white/10 hover:text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">วิเคราะห์</Link>
          <Link href="/reports" aria-label="รายงาน" className="min-h-11 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[var(--px-text)] transition-colors hover:bg-white/10 hover:text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">รายงาน</Link>
        </nav>
        <span className="hidden rounded-full border border-white/20 bg-white/5 px-3 py-1.5 text-xs text-[var(--px-text)] sm:inline-flex">พื้นที่ทำงานในเครื่อง</span>
      </header>
    </div>
  );
}
