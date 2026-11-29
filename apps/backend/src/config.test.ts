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

  it.each(["0.0.0.0", "192.168.1.20", "localhost", "::", "2001:db8::1"])(
    "rejects non-loopback backend bind %s",
    (host) => {
      expect(() => loadBackendConfig({ ...validEnv, BACKEND_HOST: host })).toThrow(
        "BACKEND_HOST must be a loopback IP address",
      );
    },
  );

  it.each([
    "https://127.0.0.1:3000",
    "http://0.0.0.0:3000",
    "http://localhost:3000",
    "http://127.0.0.1:3001",
    "http://user@127.0.0.1:3000",
    "http://127.0.0.1:3000/path",
  ])("rejects unsafe app origin %s", (origin) => {
    expect(() => loadBackendConfig({ ...validEnv, APP_ORIGIN: origin })).toThrow(
      "APP_ORIGIN must be an approved loopback application origin",
    );
  });
});
