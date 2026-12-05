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

export function ThemePreferenceControl({
  id,
  testId = "workspace-theme-select",
  className = "",
}: {
  id: string;
  testId?: string;
  className?: string;
}) {
  const preference = useSyncExternalStore(
    subscribeThemePreference,
    getThemePreferenceSnapshot,
    getServerThemePreferenceSnapshot,
  );

  function changePreference(nextPreference: WorkspaceThemePreference) {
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

  return (
    <select
      id={id}
      name="workspace-theme"
      data-testid={testId}
      aria-label="ธีมเว็บไซต์"
      value={preference}
      onChange={(event) => {
        if (isWorkspaceThemePreference(event.target.value)) changePreference(event.target.value);
      }}
      className={`px-theme-control ${className}`}
    >
      <option value="light">สว่าง</option>
      <option value="dark">มืด</option>
      <option value="system">ตามอุปกรณ์</option>
    </select>
  );
}
