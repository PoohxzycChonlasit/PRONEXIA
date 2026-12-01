import { resolveApplicationOrigin } from "@pronexia/contracts";

export const BACKEND_ORIGIN = "http://127.0.0.1:3001";
const PLACEHOLDER_SECRET = "replace_with_a_random_server_only_secret";

export interface FrontendGatewayConfig {
  appOrigin: URL;
  backendOrigin: typeof BACKEND_ORIGIN;
  internalApiSecret: string;
}

export function resolveFrontendGatewayConfig(
  env: Record<string, string | undefined> = process.env,
): FrontendGatewayConfig | null {
  const appOrigin = resolveApplicationOrigin(env.APP_ORIGIN);
  const backendUrl = env.BACKEND_URL === undefined ? BACKEND_ORIGIN : env.BACKEND_URL;
  const secret = env.INTERNAL_API_SECRET?.trim() ?? "";
  if (
    !appOrigin ||
    backendUrl !== BACKEND_ORIGIN ||
    !secret ||
    secret === PLACEHOLDER_SECRET
  ) return null;

  return { appOrigin: new URL(appOrigin), backendOrigin: BACKEND_ORIGIN, internalApiSecret: secret };
}

export function isAllowedSameOriginRequest(
  headers: Pick<Headers, "get">,
  method: "GET" | "POST" | "PATCH" | "DELETE",
  origin: URL,
): boolean {
  if (headers.get("host") !== origin.host) return false;
  const requestOrigin = headers.get("origin");
  if (method === "GET") return requestOrigin === null || requestOrigin === origin.origin;
  return requestOrigin === origin.origin;
}
