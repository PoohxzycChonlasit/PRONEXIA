import { describe, expect, it } from "vitest";
import { DEFAULT_APP_ORIGIN, resolveApplicationOrigin } from "./application-origin.js";

describe("application origin configuration", () => {
  it("uses the loopback origin only when the setting is absent", () => {
    expect(resolveApplicationOrigin(undefined)).toBe(DEFAULT_APP_ORIGIN);
  });

  it.each([
    "http://127.0.0.1:3000",
    "http://[::1]:3000",
    "https://pronexia.example",
    "https://pronexia.example:8443",
  ])("accepts canonical application origin %s", (value) => {
    expect(resolveApplicationOrigin(value)).toBe(value);
  });

  it.each([
    "",
    " ",
    " http://127.0.0.1:3000",
    "http://localhost:3000",
    "http://0.0.0.0:3000",
    "http://192.0.2.10:3000",
    "https://0.0.0.0",
    "https://[::]:3000",
    "https://*.example.com",
    "https://*",
    "https://exa*mple.com",
    "https://EXAMPLE.com",
    "https://example.com:443",
    "https://example.com/",
    "https://example.com/path",
    "https://example.com?mode=1",
    "https://example.com#section",
    "https://user@example.com",
    "ftp://example.com",
    "not a URL",
  ])("rejects non-canonical or unsafe application origin %s", (value) => {
    expect(resolveApplicationOrigin(value)).toBeNull();
  });
});
