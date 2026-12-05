import { describe, expect, it } from "vitest";
import {
  isWorkspaceThemePreference,
  resolveWorkspaceTheme,
  WORKSPACE_THEME_BOOTSTRAP,
  WORKSPACE_THEME_STORAGE_KEY,
} from "./workspace-theme";

describe("workspace theme preference", () => {
  it("accepts only the supported explicit preferences", () => {
    expect(isWorkspaceThemePreference("light")).toBe(true);
    expect(isWorkspaceThemePreference("dark")).toBe(true);
    expect(isWorkspaceThemePreference("system")).toBe(true);
    expect(isWorkspaceThemePreference(undefined)).toBe(false);
    expect(isWorkspaceThemePreference("")).toBe(false);
    expect(isWorkspaceThemePreference("sepia")).toBe(false);
  });

  it("resolves system preference while preserving explicit light and dark", () => {
    expect(resolveWorkspaceTheme("system", false)).toBe("light");
    expect(resolveWorkspaceTheme("system", true)).toBe("dark");
    expect(resolveWorkspaceTheme("light", true)).toBe("light");
    expect(resolveWorkspaceTheme("dark", false)).toBe("dark");
  });

  it("bootstraps the validated stored preference before hydration", () => {
    expect(WORKSPACE_THEME_STORAGE_KEY).toBe("pronexia.workspace-theme");
    expect(WORKSPACE_THEME_BOOTSTRAP).toContain("localStorage.getItem");
    expect(WORKSPACE_THEME_BOOTSTRAP).toContain("root.dataset.workspaceThemePreference=preference");
    expect(WORKSPACE_THEME_BOOTSTRAP).toContain("root.dataset.workspaceTheme=");
  });
});
