export type WorkspaceThemePreference = "light" | "dark" | "system";
export type WorkspaceTheme = Exclude<WorkspaceThemePreference, "system">;

export const WORKSPACE_THEME_STORAGE_KEY = "pronexia.workspace-theme";

export function isWorkspaceThemePreference(value: string | undefined): value is WorkspaceThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

export function resolveWorkspaceTheme(preference: WorkspaceThemePreference, systemPrefersDark: boolean): WorkspaceTheme {
  if (preference === "system") return systemPrefersDark ? "dark" : "light";
  return preference;
}

/** Runs in the root layout before hydration so saved preferences style Home and Workspace at first paint. */
export const WORKSPACE_THEME_BOOTSTRAP = `(()=>{const root=document.documentElement;let preference="light";try{const saved=localStorage.getItem("${WORKSPACE_THEME_STORAGE_KEY}");if(saved==="light"||saved==="dark"||saved==="system")preference=saved}catch{}const dark=window.matchMedia("(prefers-color-scheme: dark)").matches;root.dataset.workspaceThemePreference=preference;root.dataset.workspaceTheme=preference==="system"?(dark?"dark":"light"):preference})();`;
