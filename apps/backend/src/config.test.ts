import { describe, expect, it } from "vitest";
import { loadBackendConfig } from "./config.js";

const validEnv: NodeJS.ProcessEnv = {
  BACKEND_HOST: "127.0.0.1",
  BACKEND_PORT: "3001",
  APP_ORIGIN: "http://127.0.0.1:3000",
  INTERNAL_API_SECRET: "test-only-secret-value",
};

describe("backend runtime configuration", () => {
  it("accepts explicit IPv4 and IPv6 loopback binds and app origins", () => {
    expect(loadBackendConfig(validEnv).host).toBe("127.0.0.1");
    expect(
      loadBackendConfig({ ...validEnv, BACKEND_HOST: "::1", APP_ORIGIN: "http://[::1]:3000" }).host,
    ).toBe("::1");
  });

  it("defaults an absent application origin to IPv4 loopback", () => {
    expect(loadBackendConfig({ ...validEnv, APP_ORIGIN: undefined }).appOrigin).toBe("http://127.0.0.1:3000");
  });

  it("accepts a canonical HTTPS application origin while keeping the backend loopback-bound", () => {
    const config = loadBackendConfig({ ...validEnv, APP_ORIGIN: "https://pronexia.example:8443" });
    expect(config).toMatchObject({ host: "127.0.0.1", appOrigin: "https://pronexia.example:8443" });
  });

  it.each(["0.0.0.0", "192.168.1.20", "localhost", "::", "2001:db8::1"])(
    "rejects non-loopback backend bind %s",
    (host) => {
      expect(() => loadBackendConfig({ ...validEnv, BACKEND_HOST: host })).toThrow(
        "BACKEND_HOST must be a loopback IP address",
      );
    },
  );

  it.each([
    "",
    " ",
    "http://0.0.0.0:3000",
    "http://localhost:3000",
    "http://127.0.0.1:3001",
    "http://user@127.0.0.1:3000",
    "http://127.0.0.1:3000/path",
    "https://0.0.0.0",
    "https://[::]:3000",
    "https://*.example.com",
    "https://example.com/path",
    "https://example.com?mode=1",
    "https://example.com#section",
    "https://user@example.com",
    "ftp://example.com",
    "https://EXAMPLE.com",
  ])("rejects unsafe app origin %s", (origin) => {
    expect(() => loadBackendConfig({ ...validEnv, APP_ORIGIN: origin })).toThrow(
      "APP_ORIGIN must be a canonical HTTPS origin or an approved loopback HTTP origin",
    );
  });

  it.each([undefined, "", "replace_with_a_random_server_only_secret"])(
    "rejects missing or placeholder internal API credentials",
    (secret) => {
      expect(() => loadBackendConfig({ ...validEnv, INTERNAL_API_SECRET: secret })).toThrow(
        "INTERNAL_API_SECRET must be configured with a non-placeholder value",
      );
    },
  );
});
