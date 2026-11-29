"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { DecisionStudio } from "./DecisionStudio";
import { useDraftTransfer } from "./DraftTransfer";

const areas = [
  { href: "/", title: "Decision Lab", shortLabel: "DL", description: "วิเคราะห์และจำลองทางเลือก" },
  { href: "/reports", title: "Reports", shortLabel: "R", description: "รายงานและประวัติการวิเคราะห์" },
];

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const { transferRevision } = useDraftTransfer();
  const current = pathname.startsWith("/reports") ? "Reports" : "Decision Lab";

  return (
    <div className="min-h-screen bg-[var(--px-canvas)] text-[var(--px-graphite)] md:flex">
      <aside className={`hidden shrink-0 border-r border-[#D7DCD4] bg-white md:flex md:flex-col ${sidebarExpanded ? "w-56" : "w-16"}`}>
        <div className={`flex h-16 items-center border-b border-[#E5E8E2] ${sidebarExpanded ? "justify-between px-4" : "justify-center"}`}>
          {sidebarExpanded && <Link href="/" className="text-base font-semibold tracking-tight">PRONEXIA</Link>}
          <button
            type="button"
            onClick={() => setSidebarExpanded((expanded) => !expanded)}
            aria-label={sidebarExpanded ? "ย่อแถบนำทาง" : "ขยายแถบนำทาง"}
            aria-expanded={sidebarExpanded}
            aria-controls="workspace-desktop-navigation"
            className="grid size-9 place-items-center rounded-md border border-[#79857B] text-[var(--px-forest)] hover:bg-[#EAF0E7]"
          >
            <span aria-hidden="true">{sidebarExpanded ? "‹" : "›"}</span>
          </button>
        </div>
        <nav id="workspace-desktop-navigation" className={sidebarExpanded ? "space-y-1 p-3" : "space-y-1 p-2"} aria-label="พื้นที่ทำงานหลัก">
          {areas.map((area) => {
            const active = area.title === current;
            return (
              <Link
                key={area.href}
                href={area.href}
                aria-label={area.title}
                title={sidebarExpanded ? undefined : area.title}
                aria-current={active ? "page" : undefined}
                className={`block rounded-lg py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-forest)] ${sidebarExpanded ? "px-3" : "text-center"} ${active ? "bg-[#EAF0E7] text-[var(--px-forest)]" : "text-[#505A52] hover:bg-[#F3F5F1]"}`}
              >
                <span className="block text-sm font-semibold">{sidebarExpanded ? area.title : area.shortLabel}</span>
                {sidebarExpanded && <span className="mt-0.5 block text-xs">{area.description}</span>}
              </Link>
            );
          })}
        </nav>
        {sidebarExpanded && <p className="mt-auto border-t border-[#E5E8E2] px-5 py-4 text-xs leading-5 text-[#647067]">แบบจำลองเพื่อประกอบการตัดสินใจ<br />ความต้องการซื้อจริงยังไม่ทราบ</p>}
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 border-b border-[#D7DCD4] bg-white/95 backdrop-blur">
          <div className="flex h-14 items-center justify-between px-4 sm:px-6 lg:px-8">
            <Link href="/" className="flex items-center font-semibold md:hidden">PRONEXIA</Link>
            <p className="hidden text-sm font-medium text-[#465148] md:block">{current}</p>
            <p className="ml-auto text-xs text-[#647067]">ข้อมูลตัวอย่างระบุชัดเจน · ไม่บันทึกอัตโนมัติ</p>
          </div>
          <nav className="flex gap-2 border-t border-[#EEF0EC] px-4 py-2 md:hidden" aria-label="พื้นที่ทำงานหลัก">
            {areas.map((area) => {
              const active = area.title === current;
              return <Link key={area.href} href={area.href} aria-current={active ? "page" : undefined} className={`rounded-md px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-[var(--px-forest)] ${active ? "bg-[var(--px-forest)] text-white" : "text-[#465148] hover:bg-[#F1F3EF]"}`}>{area.title}</Link>;
            })}
          </nav>
        </header>
        <DecisionStudio key={transferRevision} hidden={pathname !== "/"} />
        {children}
      </div>
    </div>
  );
}
