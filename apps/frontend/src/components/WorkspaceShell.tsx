"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { DecisionStudio } from "./DecisionStudio";
import { useDraftTransfer } from "./DraftTransfer";
import { MaterialSurface } from "./material";
import {
  isWorkspaceThemePreference,
  resolveWorkspaceTheme,
  WORKSPACE_THEME_STORAGE_KEY,
  type WorkspaceThemePreference,
} from "../lib/workspace-theme";
import { IconHome, IconLab, IconProducts, IconReports } from "../ui";

const areas = [
  { href: "/", title: "หน้าแรก", productName: "Home", Icon: IconHome, description: "ภาพรวมตัวอย่างและข้อมูลตัดสินใจ" },
  { href: "/products", title: "สินค้า", productName: "Products", Icon: IconProducts, description: "คลังสินค้าและต้นทุน" },
  { href: "/decision-lab", title: "วิเคราะห์", productName: "Decision Lab", Icon: IconLab, description: "วิเคราะห์และจำลองทางเลือก" },
  { href: "/reports", title: "รายงาน", productName: "Reports", Icon: IconReports, description: "ประวัติผลการวิเคราะห์" },
] as const;

function isActiveArea(href: string, pathname: string) {
  if (href === "/") return pathname === "/";
  if (href === "/reports") return pathname === "/reports" || pathname.startsWith("/reports/");
  return pathname === href;
}

const WORKSPACE_THEME_CHANGE_EVENT = "pronexia-workspace-theme-change";

function getWorkspaceThemePreferenceSnapshot(): WorkspaceThemePreference {
  const preference = document.documentElement.dataset.workspaceThemePreference;
  return isWorkspaceThemePreference(preference) ? preference : "light";
}

function getServerWorkspaceThemePreference(): WorkspaceThemePreference {
  return "light";
}

function subscribeWorkspaceThemePreference(onStoreChange: () => void) {
  const root = document.documentElement;
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const syncSystemTheme = () => {
    if (root.dataset.workspaceThemePreference === "system") {
      root.dataset.workspaceTheme = resolveWorkspaceTheme("system", media.matches);
    }
  };
  const syncStoredPreference = (event: StorageEvent) => {
    if (event.key !== WORKSPACE_THEME_STORAGE_KEY) return;
    const storedPreference = event.newValue ?? undefined;
    const preference: WorkspaceThemePreference = isWorkspaceThemePreference(storedPreference) ? storedPreference : "light";
    root.dataset.workspaceThemePreference = preference;
    root.dataset.workspaceTheme = resolveWorkspaceTheme(preference, media.matches);
    onStoreChange();
  };

  media.addEventListener("change", syncSystemTheme);
  window.addEventListener("storage", syncStoredPreference);
  window.addEventListener(WORKSPACE_THEME_CHANGE_EVENT, onStoreChange);
  return () => {
    media.removeEventListener("change", syncSystemTheme);
    window.removeEventListener("storage", syncStoredPreference);
    window.removeEventListener(WORKSPACE_THEME_CHANGE_EVENT, onStoreChange);
  };
}

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const themePreference = useSyncExternalStore(
    subscribeWorkspaceThemePreference,
    getWorkspaceThemePreferenceSnapshot,
    getServerWorkspaceThemePreference,
  );
  const { transferRevision } = useDraftTransfer();

  function changeThemePreference(nextPreference: WorkspaceThemePreference) {
    const root = document.documentElement;
    root.dataset.workspaceThemePreference = nextPreference;
    root.dataset.workspaceTheme = resolveWorkspaceTheme(
      nextPreference,
      window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    try {
      window.localStorage.setItem(WORKSPACE_THEME_STORAGE_KEY, nextPreference);
    } catch {
      // The live preference still applies if browser storage is unavailable.
    }
    window.dispatchEvent(new Event(WORKSPACE_THEME_CHANGE_EVENT));
  }

  const activeArea = pathname === "/design-system"
    ? { href: "/design-system", title: "ระบบออกแบบ", productName: "Design System", description: "คลังคอมโพเนนต์และโทเคน" }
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
    {!isHome && (
    <div
      data-testid="workspace-shell"
      data-sidebar-expanded={String(sidebarExpanded)}
      className="px-ws-shell min-h-screen bg-[var(--px-canvas)] text-[var(--px-ink)] md:flex md:h-dvh md:overflow-hidden"
    >
      <a
        href="#workspace-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-[var(--px-citron)] focus:px-4 focus:py-3 focus:font-semibold focus:text-[var(--px-graphite)]"
      >
        ข้ามไปยังเนื้อหาหลัก
      </a>

      <MaterialSurface
        as="aside"
        variant="satin-ceramic"
        radius="sm"
        data-testid="workspace-sidebar"
        className={`pxMaterialScope px-ws-rail rounded-none border-r-0 border-t-0 border-b-0 text-[var(--px-ink)] hidden shrink-0 transition-[width] duration-200 ease-[var(--px-ease-standard)] motion-reduce:transition-none md:flex md:h-full md:flex-col md:overflow-y-auto md:w-[48px] ${sidebarExpanded ? "lg:w-[168px]" : "lg:w-[48px]"}`}
      >
        <div className={`flex h-9 shrink-0 items-center border-b border-[var(--px-border)] ${sidebarExpanded ? "justify-between px-2" : "justify-center gap-1 px-1"}`}>
          <Link href="/" aria-label="กลับไปยังหน้าแรก PRONEXIA" className="flex min-w-0 items-center gap-1.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
            <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded bg-[var(--px-citron)] text-xs font-bold text-[var(--px-graphite)]">P</span>
            {sidebarExpanded && (
              <span className="hidden min-w-0 lg:block">
                <span className="block truncate text-[11px] font-bold tracking-[0.1em] text-[var(--px-forest)]">PRONEXIA</span>
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setSidebarExpanded((expanded) => !expanded)}
            aria-label={sidebarExpanded ? "ย่อเมนูหลัก" : "ขยายเมนูหลัก"}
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
          aria-label="พื้นที่ทำงานหลัก"
        >
          {areas.map((area) => {
            const active = isActiveArea(area.href, pathname);
            const Icon = area.Icon;
            return (
              <Link
                key={area.href}
                href={area.href}
                aria-label={area.title}
                aria-current={active ? "page" : undefined}
                title={sidebarExpanded ? undefined : `${area.title} (${area.productName})`}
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
                  <span className="hidden min-w-0 flex-1 truncate text-[13px] font-medium lg:block">{area.title}</span>
                )}
              </Link>
            );
          })}
        </nav>

        {sidebarExpanded && (
          <p className="mt-auto hidden shrink-0 border-t border-[var(--px-border)] px-2 py-1.5 text-[10px] leading-3.5 text-[var(--px-muted)] lg:block">
            <span aria-hidden="true" className="mr-1 inline-block size-1.5 rounded-full bg-[var(--px-profit)]" />
            จำลองทางเลือกในเครื่อง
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
              <Link href="/" aria-label="กลับไปยังหน้าแรก PRONEXIA" className="rounded-sm text-xs font-bold tracking-[0.12em] text-[var(--px-forest)] md:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
                PRONEXIA
              </Link>
              <p className="hidden min-w-0 items-baseline gap-2 text-xs font-semibold md:flex">
                <span className="truncate">{activeArea.title}</span>
                <span className="truncate text-[11px] font-normal text-[var(--px-muted)]">{activeArea.productName}</span>
              </p>
              <label htmlFor="workspace-theme" className="sr-only">ธีมพื้นที่ทำงาน</label>
              <select
                id="workspace-theme"
                name="workspace-theme"
                data-testid="workspace-theme-select"
                aria-label="ธีมพื้นที่ทำงาน"
                value={themePreference}
                onChange={(event) => {
                  if (isWorkspaceThemePreference(event.target.value)) changeThemePreference(event.target.value);
                }}
                className="ml-auto min-h-11 w-[112px] shrink-0 rounded-md border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] px-2 text-xs font-medium text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]"
              >
                <option value="light">สว่าง</option>
                <option value="dark">มืด</option>
                <option value="system">ตามอุปกรณ์</option>
              </select>
              <span className="hidden items-center gap-1.5 rounded-full border border-[var(--px-border)] bg-[var(--px-surface-raised)] px-2 py-0.5 text-[10px] font-medium text-[var(--px-forest)] lg:inline-flex">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--px-citron)]" />
                พื้นที่ทำงานในเครื่อง
              </span>
            </div>
            <nav className="flex gap-1 overflow-x-auto border-t border-[var(--px-border)] bg-[var(--px-surface)] px-2 py-1 md:hidden" aria-label="พื้นที่ทำงานหลัก">
              {areas.map((area) => {
                const active = isActiveArea(area.href, pathname);
                return (
                  <Link
                    key={area.href}
                    href={area.href}
                    aria-label={area.title}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex min-h-11 shrink-0 items-center rounded px-2.5 py-1 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)] ${active ? "bg-[var(--px-active-surface)] text-[var(--px-active-text)]" : "text-[var(--px-text)] hover:bg-[var(--px-surface-raised)]"}`}
                  >
                    {area.title}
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
