"use client";

import { useSyncExternalStore } from "react";
import {
  isWorkspaceThemePreference,
  resolveWorkspaceTheme,
  WORKSPACE_THEME_STORAGE_KEY,
  type WorkspaceThemePreference,
} from "../lib/workspace-theme";

export const WORKSPACE_THEME_CHANGE_EVENT = "pronexia-workspace-theme-change";

function getThemePreferenceSnapshot(): WorkspaceThemePreference {
  const preference = document.documentElement.dataset.workspaceThemePreference;
  return isWorkspaceThemePreference(preference) ? preference : "light";
}

function getServerThemePreferenceSnapshot(): WorkspaceThemePreference {
  return "light";
}

function subscribeThemePreference(onStoreChange: () => void) {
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

const THEME_OPTIONS: readonly {
  value: WorkspaceThemePreference;
  labelTh: string;
  labelEn: string;
}[] = [
  { value: "light", labelTh: "ธีมสว่าง", labelEn: "Light theme" },
  { value: "dark", labelTh: "ธีมมืด", labelEn: "Dark theme" },
  { value: "system", labelTh: "ธีมตามอุปกรณ์", labelEn: "System theme" },
];

function ThemeIcon({ mode }: { mode: WorkspaceThemePreference }) {
  if (mode === "light") {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      </svg>
    );
  }
  if (mode === "dark") {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      </svg>
    );
  }
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="20" height="14" x="2" y="3" rx="2" />
      <line x1="8" x2="16" y1="21" y2="21" />
      <line x1="12" x2="12" y1="17" y2="21" />
    </svg>
  );
}

function applyThemePreference(nextPreference: WorkspaceThemePreference) {
  const root = document.documentElement;
  root.dataset.workspaceThemePreference = nextPreference;
  root.dataset.workspaceTheme = resolveWorkspaceTheme(
    nextPreference,
    window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
  try {
    window.localStorage.setItem(WORKSPACE_THEME_STORAGE_KEY, nextPreference);
  } catch {
    // Keep the live preference even when browser storage is unavailable.
  }
  window.dispatchEvent(new Event(WORKSPACE_THEME_CHANGE_EVENT));
}

export function ThemePreferenceControl({
  id,
  testId = "workspace-theme-select",
  locale = "th",
  className = "",
}: {
  id: string;
  testId?: string;
  locale?: "th" | "en";
  className?: string;
}) {
  const preference = useSyncExternalStore(
    subscribeThemePreference,
    getThemePreferenceSnapshot,
    getServerThemePreferenceSnapshot,
  );

  return (
    <div
      id={id}
      role="group"
      data-testid={testId}
      data-theme-preference={preference}
      aria-label={locale === "en" ? "Theme preference" : "ธีมเว็บไซต์"}
      className={`px-theme-control ${className}`}
    >
      {THEME_OPTIONS.map((option) => {
        const selected = preference === option.value;
        const label = locale === "en" ? option.labelEn : option.labelTh;
        return (
          <button
            key={option.value}
            type="button"
            data-theme-option={option.value}
            aria-pressed={selected}
            aria-label={label}
            title={label}
            onClick={() => applyThemePreference(option.value)}
            className="px-theme-option"
          >
            <ThemeIcon mode={option.value} />
          </button>
        );
      })}
    </div>
  );
}
