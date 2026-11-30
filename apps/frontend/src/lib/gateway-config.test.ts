import { describe, expect, it } from "vitest";
import { BACKEND_ORIGIN, resolveFrontendGatewayConfig } from "./gateway-config";

describe("frontend gateway runtime configuration", () => {
  it("uses the loopback defaults when the optional origins are absent", () => {
    expect(resolveFrontendGatewayConfig({ INTERNAL_API_SECRET: "test-secret" })).toMatchObject({
      appOrigin: new URL("http://127.0.0.1:3000"),
      backendOrigin: BACKEND_ORIGIN,
      internalApiSecret: "test-secret",
    });
  });

  it("accepts canonical HTTPS while keeping a fixed loopback backend", () => {
    expect(resolveFrontendGatewayConfig({
      APP_ORIGIN: "https://pronexia.example:8443",
      INTERNAL_API_SECRET: "test-secret",
    })).toMatchObject({
      appOrigin: new URL("https://pronexia.example:8443"),
      backendOrigin: BACKEND_ORIGIN,
      internalApiSecret: "test-secret",
    });
  });

  it.each(["", " ", "http://localhost:3000", "https://*.example.com", "https://*", "https://example.com/path"])(
    "fails closed for invalid application origin %s",
    (APP_ORIGIN) => {
      expect(resolveFrontendGatewayConfig({ APP_ORIGIN, INTERNAL_API_SECRET: "test-secret" })).toBeNull();
    },
  );

  it.each(["", " ", "https://attacker.example", "http://127.0.0.1:3001/"])(
    "fails closed for non-fixed backend URL %s",
    (BACKEND_URL) => {
      expect(resolveFrontendGatewayConfig({ BACKEND_URL, INTERNAL_API_SECRET: "test-secret" })).toBeNull();
    },
  );

  it.each([undefined, "", "replace_with_a_random_server_only_secret"])(
    "fails closed for absent or placeholder internal credential",
    (INTERNAL_API_SECRET) => {
      expect(resolveFrontendGatewayConfig({ INTERNAL_API_SECRET })).toBeNull();
    },
  );
});
