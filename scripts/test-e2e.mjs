import { spawn } from "node:child_process";
import { access } from "node:fs/promises";
import { once } from "node:events";
import net from "node:net";
import { Client } from "pg";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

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

  const client = new Client({ connectionString: raw, connectionTimeoutMillis: 3000 });
  try {
    await client.connect();
    const { rows } = await client.query(`
      SELECT current_database() AS database, current_user AS user_name,
             inet_server_addr()::text AS host, inet_server_port() AS port,
             role.rolsuper AS is_superuser, role.rolcreatedb AS can_create_db,
             role.rolcreaterole AS can_create_role,
             has_database_privilege(current_user, 'pronexia_test', 'CONNECT') AS can_connect_test,
             has_database_privilege(current_user, 'pronexia_dev', 'CONNECT') AS can_connect_dev,
             has_schema_privilege(current_user, 'public', 'CREATE') AS can_create_schema,
             has_table_privilege(current_user, 'public.experiment_runs', 'SELECT') AS can_select_records,
             has_table_privilege(current_user, 'public.experiment_runs', 'INSERT') AS can_insert_records,
             has_table_privilege(current_user, 'public.experiment_runs', 'UPDATE') AS can_update_records,
             has_table_privilege(current_user, 'public.experiment_runs', 'DELETE') AS can_delete_records,
             to_regclass('public.experiment_runs') IS NOT NULL AS table_exists
        FROM pg_roles AS role WHERE role.rolname = current_user
    `);
    const row = rows[0];
    if (!row || row.database !== "pronexia_test" || row.user_name !== "pronexia_test_app" ||
        row.host?.split("/")[0] !== "127.0.0.1" || row.port !== 55432 || row.is_superuser ||
        row.can_create_db || row.can_create_role || !row.can_connect_test || row.can_connect_dev ||
        row.can_create_schema || !row.can_select_records || !row.can_insert_records ||
        row.can_update_records || !row.can_delete_records || !row.table_exists) {
      throw new Error("E2E run refused: live PostgreSQL identity or app-role privileges do not match isolated pronexia_test");
    }
    console.log("E2E database preflight passed: pronexia_test_app on 127.0.0.1:55432/pronexia_test; no dev connection privilege.");
  } finally {
    await client.end().catch(() => undefined);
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

await assertPortFree(3000);
await assertPortFree(3001);

const testDatabaseUrl = useTestDatabase ? await verifiedTestDatabaseUrl() : "";

const serviceEnv = {
  ...process.env,
  APP_ORIGIN: "http://127.0.0.1:3000",
  BACKEND_HOST: "127.0.0.1",
  BACKEND_PORT: "3001",
  BACKEND_URL: "http://127.0.0.1:3001",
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
  await access(fileURLToPath(new URL("../apps/frontend/.next/BUILD_ID", import.meta.url)));
} catch {
  throw new Error("E2E run refused: run npm run build before starting browser verification");
}
const backend = spawn(process.execPath, [backendEntry], {
  cwd: root, env: serviceEnv, stdio: "inherit", windowsHide: true,
});
let frontend;
try {
  await waitFor("http://127.0.0.1:3001/api/v1/health", backend, "Backend");
  frontend = spawn(process.execPath, [
    "node_modules/next/dist/bin/next",
    "start",
    "apps/frontend",
    "--hostname",
    "127.0.0.1",
    "--port",
    "3000",
  ], { cwd: root, env: frontendEnv, stdio: "inherit", windowsHide: true });
  await waitFor("http://127.0.0.1:3000", frontend, "Frontend");

  const playwright = spawn(process.execPath, [
    "node_modules/@playwright/test/cli.js",
    "test",
    "--config",
    "scripts/playwright.config.mjs",
    ...(useTestDatabase
      ? ["tests/e2e/reports-persistence.spec.ts"]
      : ["tests/e2e/evaluation-lifecycle.spec.ts", "tests/e2e/reports-unavailable.spec.ts"]),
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
