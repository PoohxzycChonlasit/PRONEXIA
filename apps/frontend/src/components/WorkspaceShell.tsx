"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { DecisionStudio } from "./DecisionStudio";
import { useDraftTransfer } from "./DraftTransfer";

const areas = [
  { href: "/", title: "หน้าแรก", productName: "Home", shortLabel: "H", description: "ภาพรวมตัวอย่างและข้อมูลตัดสินใจ" },
  { href: "/products", title: "สินค้า", productName: "Products", shortLabel: "ส", description: "คลังสินค้าและต้นทุน" },
  { href: "/decision-lab", title: "วิเคราะห์", productName: "Decision Lab", shortLabel: "ว", description: "วิเคราะห์และจำลองทางเลือก" },
  { href: "/reports", title: "รายงาน", productName: "Reports", shortLabel: "ร", description: "ประวัติผลการวิเคราะห์" },
] as const;

function isActiveArea(href: string, pathname: string) {
  if (href === "/") return pathname === "/";
  if (href === "/reports") return pathname === "/reports" || pathname.startsWith("/reports/");
  return pathname === href;
}

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const { transferRevision } = useDraftTransfer();
  const [hasMountedLab, setHasMountedLab] = useState(pathname === "/decision-lab");
  if (pathname === "/decision-lab" && !hasMountedLab) {
    setHasMountedLab(true);
  }
  const activeArea = pathname === "/design-system"
    ? { href: "/design-system", title: "ระบบออกแบบ", productName: "Design System", shortLabel: "D", description: "คลังคอมโพเนนต์และโทเคน" }
    : pathname.startsWith("/reports/") || pathname === "/reports"
      ? areas[3]
      : pathname === "/decision-lab"
        ? areas[2]
        : pathname === "/products"
          ? areas[1]
          : areas[0];

  const isHome = pathname === "/";

  return (
    <>
    {(!isHome || hasMountedLab) && (
    <div className={isHome ? "hidden" : "min-h-screen bg-[var(--px-canvas)] text-[var(--px-ink)] md:flex"}>
      <a
        href="#workspace-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-[var(--px-citron)] focus:px-4 focus:py-3 focus:font-semibold focus:text-[var(--px-graphite)]"
      >
        ข้ามไปยังเนื้อหาหลัก
      </a>

      <aside className={`hidden shrink-0 border-r border-[var(--px-border)] bg-[var(--px-surface)] text-[var(--px-ink)] md:sticky md:top-0 md:flex md:h-screen md:flex-col ${sidebarExpanded ? "md:w-60" : "md:w-[5.25rem]"}`}>
        <div className={`flex h-16 items-center border-b border-[var(--px-border)] ${sidebarExpanded ? "justify-between px-3" : "justify-between px-2"}`}>
          <Link href="/" aria-label="กลับไปยังหน้าแรก PRONEXIA" className="flex min-w-0 items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
            <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-lg bg-[var(--px-citron)] font-bold text-[var(--px-graphite)] ${sidebarExpanded ? "size-9" : "size-8"}`}>P</span>
            {sidebarExpanded && <span className="min-w-0"><span className="block text-sm font-bold tracking-[0.12em] text-[var(--px-forest)]">PRONEXIA</span><span className="block text-[10px] text-[var(--px-muted)]">พื้นที่ตัดสินใจค้าปลีก</span></span>}
          </Link>
          <button
            type="button"
            onClick={() => setSidebarExpanded((expanded) => !expanded)}
            aria-label={sidebarExpanded ? "ย่อเมนูหลัก" : "ขยายเมนูหลัก"}
            aria-expanded={sidebarExpanded}
            aria-controls="workspace-desktop-navigation"
            className={`grid shrink-0 place-items-center rounded-md border border-[var(--px-control-border)] text-[var(--px-ink)] hover:bg-[var(--px-surface-raised)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)] ${sidebarExpanded ? "size-9" : "size-8"}`}
          >
            <span aria-hidden="true">{sidebarExpanded ? "‹" : "›"}</span>
          </button>
        </div>

        <nav
          id="workspace-desktop-navigation"
          className={sidebarExpanded ? "space-y-1 p-3" : "space-y-1 p-2"}
          aria-label="พื้นที่ทำงานหลัก"
        >
          {areas.map((area) => {
            const active = isActiveArea(area.href, pathname);
            return (
              <Link
                key={area.href}
                href={area.href}
                aria-label={area.title}
                aria-current={active ? "page" : undefined}
                title={sidebarExpanded ? undefined : area.title}
                className={`block rounded-lg border px-3 py-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)] ${sidebarExpanded ? "" : "text-center"} ${active ? "border-[var(--px-forest)]/30 bg-[var(--px-surface-raised)] text-[var(--px-forest)] shadow-2xs" : "border-transparent text-[var(--px-text)] hover:bg-[var(--px-surface-raised)]"}`}
              >
                <span className="block text-sm font-semibold">{sidebarExpanded ? area.title : area.shortLabel}</span>
                {sidebarExpanded && <span className="mt-0.5 block text-xs text-[var(--px-muted)]">{area.productName} · {area.description}</span>}
              </Link>
            );
          })}
        </nav>

        {sidebarExpanded && (
          <p className="mt-auto border-t border-[var(--px-border)] px-4 py-4 text-xs leading-6 text-[var(--px-muted)]">
            ใช้ตัวเลขที่ระบุเพื่อเปรียบเทียบทางเลือก<br />ไม่ใช่ระบบพยากรณ์ยอดขาย
          </p>
        )}
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b border-[var(--px-border)] bg-[var(--px-surface)] text-[var(--px-ink)]">
          <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <Link href="/" aria-label="กลับไปยังหน้าแรก PRONEXIA" className="rounded-sm font-bold tracking-[0.12em] text-[var(--px-forest)] md:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
              PRONEXIA
            </Link>
            <p className="hidden min-w-0 text-sm font-semibold md:block">
              {activeArea.title}<span className="ml-2 font-normal text-[var(--px-muted)]">{activeArea.productName}</span>
            </p>
            <span className="ml-auto rounded-full border border-[var(--px-border)] px-2.5 py-1 text-[11px] font-medium text-[var(--px-forest)]">
              พื้นที่ทำงานในเครื่อง
            </span>
          </div>
          <nav className="flex gap-1 overflow-x-auto border-t border-[var(--px-border)] px-3 py-2 md:hidden" aria-label="พื้นที่ทำงานหลัก">
            {areas.map((area) => {
              const active = isActiveArea(area.href, pathname);
              return (
                <Link
                  key={area.href}
                  href={area.href}
                  aria-label={area.title}
                  aria-current={active ? "page" : undefined}
                  className={`min-h-10 shrink-0 rounded-md px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)] ${active ? "bg-[var(--px-surface-raised)] text-[var(--px-forest)]" : "text-[var(--px-text)] hover:bg-[var(--px-surface-raised)]"}`}
                >
                  {area.title}
                </Link>
              );
            })}
          </nav>
        </header>

        <div id="workspace-content" tabIndex={-1} className="min-w-0">
          {(pathname === "/decision-lab" || hasMountedLab) ? (
            <DecisionStudio key={transferRevision} hidden={pathname !== "/decision-lab"} />
          ) : null}
          {!isHome && children}
        </div>
      </div>
    </div>
    )}
    {isHome && children}
    </>
  );
}
