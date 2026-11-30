export const DEFAULT_APP_ORIGIN = "http://127.0.0.1:3000";

const LOCAL_HTTP_APP_ORIGINS = new Set([
  DEFAULT_APP_ORIGIN,
  "http://[::1]:3000",
]);

/** Resolves the configured public application identity without trusting proxy headers. */
export function resolveApplicationOrigin(value: string | undefined): string | null {
  if (value === undefined) return DEFAULT_APP_ORIGIN;

  try {
    const parsed = new URL(value);
    const hostname = parsed.hostname.toLowerCase();
    if (
      value !== parsed.origin ||
      parsed.username !== "" ||
      parsed.password !== "" ||
      hostname === "0.0.0.0" ||
      hostname === "[::]" ||
      hostname.includes("*")
    ) return null;

    if (parsed.protocol === "https:") return value;
    if (parsed.protocol === "http:" && LOCAL_HTTP_APP_ORIGINS.has(value)) return value;
    return null;
  } catch {
    return null;
  }
}
