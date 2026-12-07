"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { DecisionStudio } from "./DecisionStudio";
import { useDraftTransfer } from "./DraftTransfer";
import { ThemePreferenceControl } from "./ThemePreferenceControl";
import { MaterialSurface } from "./material";
import { IconHome, IconLab, IconProducts, IconReports } from "../ui";
import { useAppLocale } from "../lib/app-locale";

const areas = [
  { href: "/", titleTh: "หน้าแรก", titleEn: "Home", productName: "Home", Icon: IconHome },
  { href: "/products", titleTh: "สินค้า", titleEn: "Products", productName: "Products", Icon: IconProducts },
  { href: "/decision-lab", titleTh: "วิเคราะห์", titleEn: "Decision Lab", productName: "Decision Lab", Icon: IconLab },
  { href: "/reports", titleTh: "รายงาน", titleEn: "Reports", productName: "Reports", Icon: IconReports },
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
  const { locale, isTh, setLocale } = useAppLocale();

  const activeArea = pathname === "/design-system"
    ? { href: "/design-system", titleTh: "ระบบออกแบบ", titleEn: "Design System", productName: "Design System" }
    : pathname.startsWith("/reports/") || pathname === "/reports"
      ? areas[3]
      : pathname === "/decision-lab"
        ? areas[2]
        : pathname === "/products"
          ? areas[1]
          : areas[0];
  const activeTitle = isTh ? activeArea.titleTh : activeArea.titleEn;

  const isHome = pathname === "/";

  return (
    <>
    {!isHome && (
    <div
      data-testid="workspace-shell"
      data-sidebar-expanded={String(sidebarExpanded)}
      lang={locale}
      className="px-ws-shell min-h-screen bg-[var(--px-canvas)] text-[var(--px-ink)] md:flex md:h-dvh md:overflow-hidden"
    >
      <a
        href="#workspace-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-[var(--px-active-fill)] focus:px-4 focus:py-3 focus:font-semibold focus:text-[var(--px-on-active)]"
      >
        {isTh ? "ข้ามไปยังเนื้อหาหลัก" : "Skip to main content"}
      </a>

      <MaterialSurface
        as="aside"
        variant="satin-ceramic"
        radius="sm"
        data-testid="workspace-sidebar"
        className={`pxMaterialScope px-ws-rail rounded-none border-r-0 border-t-0 border-b-0 text-[var(--px-ink)] hidden shrink-0 transition-[width] duration-200 ease-[var(--px-ease-standard)] motion-reduce:transition-none md:flex md:h-full md:flex-col md:overflow-y-auto md:w-[48px] ${sidebarExpanded ? "lg:w-[168px]" : "lg:w-[48px]"}`}
      >
        <div className={`flex h-9 shrink-0 items-center border-b border-[var(--px-border)] ${sidebarExpanded ? "justify-between px-2" : "justify-center gap-1 px-1"}`}>
          <Link href="/" aria-label={isTh ? "กลับไปยังหน้าแรก PRONEXIA" : "Return to PRONEXIA home"} className="flex min-w-0 items-center gap-1.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
            <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded bg-[var(--px-active-fill)] text-xs font-bold text-[var(--px-on-active)]">P</span>
            {sidebarExpanded && (
              <span className="hidden min-w-0 lg:block">
                <span className="block truncate text-[11px] font-bold tracking-[0.1em] text-[var(--px-brand-text)]">PRONEXIA</span>
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setSidebarExpanded((expanded) => !expanded)}
            aria-label={sidebarExpanded ? (isTh ? "ย่อเมนูหลัก" : "Collapse main menu") : (isTh ? "ขยายเมนูหลัก" : "Expand main menu")}
            aria-expanded={sidebarExpanded}
            aria-controls="workspace-desktop-navigation"
            className="grid size-6 shrink-0 place-items-center rounded border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] text-xs text-[var(--px-ink)] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)] motion-reduce:transition-none"
          >
            <span aria-hidden="true">{sidebarExpanded ? "‹" : "›"}</span>
          </button>
        </div>

        <nav
          id="workspace-desktop-navigation"
          className={sidebarExpanded ? "flex-1 space-y-0.5 overflow-y-auto px-1.5 py-1.5" : "flex-1 space-y-0.5 overflow-y-auto px-1 py-1.5"}
          aria-label={isTh ? "พื้นที่ทำงานหลัก" : "Main workspace"}
        >
          {areas.map((area) => {
            const active = isActiveArea(area.href, pathname);
            const areaTitle = isTh ? area.titleTh : area.titleEn;
            const Icon = area.Icon;
            return (
              <Link
                key={area.href}
                href={area.href}
                aria-label={areaTitle}
                aria-current={active ? "page" : undefined}
                title={sidebarExpanded ? undefined : `${areaTitle} (${area.productName})`}
                className={`group relative flex items-center rounded border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)] motion-reduce:transition-none ${
                  sidebarExpanded ? "gap-2 px-2 py-1" : "justify-center p-1.5"
                } ${
                  active
                    ? "border-[var(--px-active-border)] bg-[var(--px-active-surface)] text-[var(--px-active-text)] shadow-2xs"
                    : "border-transparent text-[var(--px-muted)] hover:bg-[var(--px-surface-raised)]/80 hover:text-[var(--px-ink)]"
                }`}
              >
                <Icon
                  size={15}
                  className={`shrink-0 ${active ? "text-[var(--px-active-text)]" : "text-[var(--px-muted)] group-hover:text-[var(--px-ink)]"}`}
                />
                {sidebarExpanded && (
                  <span className="hidden min-w-0 flex-1 truncate text-[13px] font-medium lg:block">{areaTitle}</span>
                )}
              </Link>
            );
          })}
        </nav>

        {sidebarExpanded && (
          <p className="mt-auto hidden shrink-0 border-t border-[var(--px-border)] px-2 py-1.5 text-[10px] leading-3.5 text-[var(--px-muted)] lg:block">
            <span aria-hidden="true" className="mr-1 inline-block size-1.5 rounded-full bg-[var(--px-brand-green)]" />
            {isTh ? "จำลองทางเลือกในเครื่อง" : "Local scenario simulation"}
          </p>
        )}
      </MaterialSurface>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header
          data-testid="workspace-toolbar"
          className="px-ws-toolbar sticky top-0 z-30 shrink-0 border-b border-[var(--px-border)] bg-[var(--px-surface)] text-[var(--px-ink)] md:static"
        >
          <MaterialSurface variant="clear-glass" radius="sm" className="pxMaterialScope !rounded-none p-0">
            <div className="flex min-h-11 items-center justify-between gap-2 px-3 sm:px-4">
              <Link href="/" aria-label="กลับไปยังหน้าแรก PRONEXIA" className="rounded-sm text-xs font-bold tracking-[0.12em] text-[var(--px-brand-text)] md:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
                PRONEXIA
              </Link>
              <p className="hidden min-w-0 items-baseline gap-2 text-xs font-semibold md:flex">
                <span className="truncate">{activeTitle}</span>
                <span className="truncate text-[11px] font-normal text-[var(--px-muted)]">{activeArea.productName}</span>
              </p>
              <div className="ml-auto flex shrink-0 items-center gap-2">
                <ThemePreferenceControl id="workspace-theme" locale={locale} className="shrink-0" />
                <div
                  role="group"
                  data-testid="workspace-lang-switch"
                  aria-label={isTh ? "สลับภาษา" : "Language switch"}
                  className="inline-flex h-9 items-center rounded-full border border-[var(--px-border)] bg-[var(--px-surface)] p-[3px]"
                >
                  {(["th", "en"] as const).map((code) => (
                    <button
                      key={code}
                      type="button"
                      data-workspace-lang={code}
                      aria-pressed={locale === code}
                      onClick={() => setLocale(code)}
                      className={`h-7 min-w-9 rounded-full px-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)] ${
                        locale === code
                          ? "bg-[var(--px-active-surface)] text-[var(--px-active-text)] shadow-xs"
                          : "text-[var(--px-muted)] hover:text-[var(--px-ink)]"
                      }`}
                    >
                      {code.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
              <span className="hidden items-center gap-1.5 rounded-full border border-[var(--px-border)] bg-[var(--px-surface-raised)] px-2 py-0.5 text-[10px] font-medium text-[var(--px-brand-text)] lg:inline-flex">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--px-active-fill)]" />
                {isTh ? "พื้นที่ทำงานในเครื่อง" : "Local workspace"}
              </span>
            </div>
            <nav className="flex gap-1 overflow-x-auto border-t border-[var(--px-border)] bg-[var(--px-surface)] px-2 py-1 md:hidden" aria-label={isTh ? "พื้นที่ทำงานหลัก" : "Primary workspace"}>
              {areas.map((area) => {
                const active = isActiveArea(area.href, pathname);
                const areaTitle = isTh ? area.titleTh : area.titleEn;
                return (
                  <Link
                    key={area.href}
                    href={area.href}
                    aria-label={areaTitle}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex min-h-11 shrink-0 items-center rounded px-2.5 py-1 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)] ${active ? "bg-[var(--px-active-surface)] text-[var(--px-active-text)]" : "text-[var(--px-text)] hover:bg-[var(--px-surface-raised)]"}`}
                  >
                    {areaTitle}
                  </Link>
                );
              })}
            </nav>
          </MaterialSurface>
        </header>

        <div id="workspace-content" tabIndex={-1} className="min-h-0 min-w-0 flex-1 md:overflow-y-auto">
          {pathname === "/decision-lab" ? <DecisionStudio key={transferRevision} /> : null}
          {children}
        </div>
      </div>
    </div>
    )}
    {isHome && children}
    </>
  );
}
