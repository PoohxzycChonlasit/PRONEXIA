import { spawn } from "node:child_process";
import { access, readdir } from "node:fs/promises";
import { once } from "node:events";
import net from "node:net";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { resolveMandatoryE2eSpecs } from "./e2e-spec-manifest.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const useTestDatabase = process.argv.slice(2).length === 1 && process.argv[2] === "--with-test-db";
if (process.argv.slice(2).length > 0 && !useTestDatabase) {
  throw new Error("Usage: node scripts/test-e2e.mjs [--with-test-db]");
}
const secret = process.env.INTERNAL_API_SECRET?.trim();
if (!secret || secret === "replace_with_a_random_server_only_secret") {
  throw new Error("E2E run refused: INTERNAL_API_SECRET must be supplied through the process environment");
}
const browserCandidates = [
  process.env.PRONEXIA_CHROMIUM_PATH,
  process.env.PROGRAMFILES && `${process.env.PROGRAMFILES}\\Google\\Chrome\\Application\\chrome.exe`,
  process.env["PROGRAMFILES(X86)"] && `${process.env["PROGRAMFILES(X86)"]}\\Google\\Chrome\\Application\\chrome.exe`,
].filter(Boolean);
let browserExecutable;
for (const candidate of browserCandidates) {
  try {
    await access(candidate);
    browserExecutable = candidate;
    break;
  } catch {}
}
if (!browserExecutable) throw new Error("E2E run refused: no installed Chrome executable was found; browser downloads are not performed by this runner");

const frontendPort = 3000;
const backendPort = 3001;

const frontendRoot = resolve(root, "apps/frontend");
const configuredDistDir = process.env.PRONEXIA_NEXT_DIST_DIR?.trim() || ".next";
const frontendDistRoot = resolve(frontendRoot, configuredDistDir);
const relativeDistRoot = relative(frontendRoot, frontendDistRoot);
if (isAbsolute(configuredDistDir) || relativeDistRoot === ".." || relativeDistRoot.startsWith(`..${sep}`)) {
  throw new Error("E2E run refused: PRONEXIA_NEXT_DIST_DIR must stay inside apps/frontend");
}

async function verifiedTestDatabaseUrl() {
  const raw = process.env.TEST_DATABASE_URL;
  if (!raw) throw new Error("E2E run refused: TEST_DATABASE_URL is required for the database-backed Reports suite");
  let url;
  try { url = new URL(raw); } catch { throw new Error("E2E run refused: TEST_DATABASE_URL is invalid"); }
  const database = decodeURIComponent(url.pathname.replace(/^\//, ""));
  const user = decodeURIComponent(url.username);
  if (!["postgres:", "postgresql:"].includes(url.protocol) || url.hostname !== "127.0.0.1" ||
      url.port !== "55432" || database !== "pronexia_test" || user !== "pronexia_test_app" || url.hash ||
      [...url.searchParams.entries()].some(([key, value]) => key !== "schema" || value !== "public")) {
    throw new Error("E2E run refused: TEST_DATABASE_URL must target only pronexia_test_app on 127.0.0.1:55432/pronexia_test");
  }

  const guardUrl = new URL("../apps/backend/dist/src/database/test-database-guard.js", import.meta.url);
  try {
    await access(guardUrl);
  } catch {
    throw new Error("E2E run refused: run npm run build before starting browser verification");
  }
  try {
    const { verifyIsolatedTestTarget } = await import(guardUrl.href);
    await verifyIsolatedTestTarget(raw, "pronexia_test_app");
    console.log("E2E database preflight passed: pronexia_test_app on 127.0.0.1:55432/pronexia_test; no dev connection privilege.");
  } catch {
    throw new Error("E2E run refused: live PostgreSQL identity or app-role privileges do not match isolated pronexia_test");
  }
  return raw;
}

async function assertPortFree(port) {
  await new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => server.close(resolve));
  }).catch(() => {
    throw new Error(`E2E run refused: loopback port ${port} is already occupied`);
  });
}

async function waitFor(url, child, label) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`${label} exited before becoming ready`);
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1000) });
      if (response.ok) return;
    } catch {}
    await delay(250);
  }
  throw new Error(`${label} did not become ready within 30 seconds`);
}

await assertPortFree(frontendPort);
await assertPortFree(backendPort);

const testDatabaseUrl = useTestDatabase ? await verifiedTestDatabaseUrl() : "";

const serviceEnv = {
  ...process.env,
  APP_ORIGIN: `http://127.0.0.1:${frontendPort}`,
  PLAYWRIGHT_BASE_URL: `http://127.0.0.1:${frontendPort}`,
  BACKEND_HOST: "127.0.0.1",
  BACKEND_PORT: String(backendPort),
  BACKEND_URL: `http://127.0.0.1:${backendPort}`,
  INTERNAL_API_SECRET: secret,
  DATABASE_URL: testDatabaseUrl,
  MIGRATION_DATABASE_URL: "",
  TEST_DATABASE_URL: "",
  TEST_MIGRATION_DATABASE_URL: "",
  PRONEXIA_CHROMIUM_PATH: browserExecutable,
};
const frontendEnv = {
  ...serviceEnv,
  DATABASE_URL: "",
  MIGRATION_DATABASE_URL: "",
  TEST_DATABASE_URL: "",
  TEST_MIGRATION_DATABASE_URL: "",
};
const backendEntry = fileURLToPath(new URL("../apps/backend/dist/src/main.js", import.meta.url));
try {
  await access(backendEntry);
  await access(resolve(frontendDistRoot, "BUILD_ID"));
} catch {
  throw new Error("E2E run refused: run npm run build before starting browser verification");
}
const backend = spawn(process.execPath, [backendEntry], {
  cwd: root, env: serviceEnv, stdio: "inherit", windowsHide: true,
});
let frontend;
try {
  await waitFor(`http://127.0.0.1:${backendPort}/api/v1/health`, backend, "Backend");
  frontend = spawn(process.execPath, [
    "node_modules/next/dist/bin/next",
    "start",
    "apps/frontend",
    "--hostname",
    "127.0.0.1",
    "--port",
    String(frontendPort),
  ], { cwd: root, env: frontendEnv, stdio: "inherit", windowsHide: true });
  await waitFor(`http://127.0.0.1:${frontendPort}`, frontend, "Frontend");

  const e2eDir = fileURLToPath(new URL("../tests/e2e", import.meta.url));
  const discoveredSpecs = (await readdir(e2eDir))
    .filter((entry) => entry.endsWith(".spec.ts"))
    .sort()
    .map((entry) => `tests/e2e/${entry}`);
  const selectedSpecs = resolveMandatoryE2eSpecs(discoveredSpecs, { useTestDatabase });

  const playwright = spawn(process.execPath, [
    "node_modules/@playwright/test/cli.js",
    "test",
    "--config",
    "scripts/playwright.config.mjs",
    ...selectedSpecs,
  ], { cwd: root, env: frontendEnv, stdio: "inherit", windowsHide: true });
  process.exitCode = await new Promise((resolve, reject) => {
    playwright.once("error", reject);
    playwright.once("exit", (status, signal) => resolve(status ?? (signal ? 1 : 0)));
  });
} finally {
  await Promise.all([frontend, backend].filter(Boolean).map(async (child) => {
    if (child.exitCode !== null || child.signalCode !== null) return;
    const stopped = once(child, "exit");
    child.kill();
    await stopped;
  }));
}
