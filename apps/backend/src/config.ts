export interface BackendConfig {
  host: string;
  port: number;
  appOrigin: string;
  internalApiSecret: string;
}

export function loadBackendConfig(env: NodeJS.ProcessEnv = process.env): BackendConfig {
  const host = env.BACKEND_HOST?.trim() || "127.0.0.1";
  const port = Number(env.BACKEND_PORT?.trim() || "3001");
  const appOrigin = env.APP_ORIGIN?.trim() || "http://127.0.0.1:3000";
  const internalApiSecret = env.INTERNAL_API_SECRET?.trim() || "";

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid BACKEND_PORT: ${env.BACKEND_PORT}`);
  }
  if (!internalApiSecret || internalApiSecret === "replace_with_a_random_server_only_secret") {
    throw new Error("INTERNAL_API_SECRET must be configured with a non-placeholder value");
  }

  return { host, port, appOrigin, internalApiSecret };
}
