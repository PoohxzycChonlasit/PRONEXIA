import { isIP } from "node:net";

export interface BackendConfig {
  host: string;
  port: number;
  appOrigin: string;
  internalApiSecret: string;
}

const LOOPBACK_APP_ORIGINS = new Set([
  "http://127.0.0.1:3000",
  "http://[::1]:3000",
]);

function isLoopbackHost(host: string): boolean {
  const ipVersion = isIP(host);
  if (ipVersion === 4) return host.startsWith("127.");
  return ipVersion === 6 && host.toLowerCase() === "::1";
}

export function loadBackendConfig(env: NodeJS.ProcessEnv = process.env): BackendConfig {
  const host = env.BACKEND_HOST?.trim() || "127.0.0.1";
  const port = Number(env.BACKEND_PORT?.trim() || "3001");
  const appOrigin = env.APP_ORIGIN?.trim() || "http://127.0.0.1:3000";
  const internalApiSecret = env.INTERNAL_API_SECRET?.trim() || "";

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid BACKEND_PORT: ${env.BACKEND_PORT}`);
  }
  if (!isLoopbackHost(host)) {
    throw new Error("BACKEND_HOST must be a loopback IP address");
  }
  if (!LOOPBACK_APP_ORIGINS.has(appOrigin)) {
    throw new Error("APP_ORIGIN must be an approved loopback application origin");
  }
  if (!internalApiSecret || internalApiSecret === "replace_with_a_random_server_only_secret") {
    throw new Error("INTERNAL_API_SECRET must be configured with a non-placeholder value");
  }

  return { host, port, appOrigin, internalApiSecret };
}
