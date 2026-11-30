import Link from "next/link";

export function HomeHeader() {
  return (
    <header className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-white/15 py-3 sm:min-h-[4.5rem] sm:py-0">
      <Link href="/" aria-label="PRONEXIA หน้าแรก" aria-current="page" className="inline-flex min-h-11 items-center gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
        <span aria-hidden="true" className="grid size-8 place-items-center rounded-sm bg-[var(--px-citron)] font-bold text-[var(--px-graphite)]">P</span>
        <span className="font-bold tracking-[0.12em] text-[var(--px-citron)]">PRONEXIA</span>
      </Link>
      <nav className="flex items-center gap-1 sm:gap-3" aria-label="เมนูหลัก">
        <Link href="/" aria-current="page" className="min-h-11 rounded-md px-3 py-3 text-sm font-semibold text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">หน้าแรก</Link>
        <Link href="/decision-lab" aria-label="วิเคราะห์" className="min-h-11 rounded-md px-3 py-3 text-sm font-semibold text-[var(--px-text)] hover:bg-white/5 hover:text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">วิเคราะห์</Link>
        <Link href="/reports" aria-label="รายงาน" className="min-h-11 rounded-md px-3 py-3 text-sm font-semibold text-[var(--px-text)] hover:bg-white/5 hover:text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">รายงาน</Link>
      </nav>
      <span className="hidden rounded-full border border-white/20 px-3 py-1.5 text-xs text-[var(--px-muted)] sm:inline-flex">พื้นที่ทำงานในเครื่อง</span>
    </header>
  );
}
