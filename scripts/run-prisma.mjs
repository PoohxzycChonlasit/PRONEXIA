import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { Client } from "pg";

const root = fileURLToPath(new URL("../", import.meta.url));
const args = process.argv.slice(2);
const [environment] = args;
if (args.length !== 3 || !["dev", "test"].includes(environment) ||
    args[1] !== "migrate" || args[2] !== "deploy") {
  throw new Error("Usage: node scripts/run-prisma.mjs <dev|test> migrate deploy");
}

const expected = {
  host: "127.0.0.1",
  port: "55432",
  database: `pronexia_${environment}`,
  otherDatabase: environment === "dev" ? "pronexia_test" : "pronexia_dev",
  user: `pronexia_${environment}_migrator`,
};

function readMigrationUrl() {
  const key = environment === "test" ? "TEST_MIGRATION_DATABASE_URL" : "MIGRATION_DATABASE_URL";
  const raw = process.env[key];
  if (!raw) throw new Error(`Refusing migration: ${key} is required`);
  try {
    const url = new URL(raw);
    if (["postgres:", "postgresql:"].includes(url.protocol) && url.hostname === expected.host &&
        url.port === expected.port && decodeURIComponent(url.pathname) === `/${expected.database}` &&
        decodeURIComponent(url.username) === expected.user && !url.hash &&
        [...url.searchParams.entries()].every(([name, value]) => name === "schema" && value === "public")) {
      return raw;
    }
  } catch {
    // A malformed URL receives the same redacted error as the wrong target.
  }
  throw new Error(`Refusing migration: ${key} must target ${expected.user} on ${expected.host}:${expected.port}/${expected.database}`);
}

async function preflight(connectionString) {
  const client = new Client({ connectionString, connectionTimeoutMillis: 3000 });
  try {
    await client.connect();
    const result = await client.query(`
      SELECT current_database() AS database,
             current_user AS user_name,
             inet_server_addr()::text AS host,
             inet_server_port() AS port,
             role.rolsuper AS is_superuser,
             role.rolcreatedb AS can_create_db,
             role.rolcreaterole AS can_create_role,
             has_database_privilege(current_user, $1, 'CONNECT') AS can_connect_target,
             has_database_privilege(current_user, $2, 'CONNECT') AS can_connect_other,
             has_schema_privilege(current_user, 'public', 'CREATE') AS can_create_schema
        FROM pg_roles AS role
       WHERE role.rolname = current_user
    `, [expected.database, expected.otherDatabase]);
    const row = result.rows[0];
    if (!row || row.database !== expected.database || row.user_name !== expected.user ||
        row.host?.split("/")[0] !== expected.host || row.port !== Number(expected.port) || row.is_superuser ||
        row.can_create_db || row.can_create_role || !row.can_connect_target || row.can_connect_other ||
        !row.can_create_schema) {
      const identity = row ? {
        database: row.database,
        user: row.user_name,
        host: row.host,
        port: row.port,
        elevated: Boolean(row.is_superuser || row.can_create_db || row.can_create_role),
        canConnectTarget: Boolean(row.can_connect_target),
        canConnectOther: Boolean(row.can_connect_other),
        canCreateSchema: Boolean(row.can_create_schema),
      } : null;
      throw new Error(`Refusing migration: connected PostgreSQL identity or migrator privileges do not match the isolated target (${JSON.stringify(identity)})`);
    }
  } finally {
    await client.end().catch(() => undefined);
  }
}

const migrationUrl = readMigrationUrl();
await preflight(migrationUrl);
console.log(`Migration preflight passed: isolated ${expected.database} and migrator verified.`);

const env = { ...process.env, MIGRATION_DATABASE_URL: migrationUrl };
delete env.DATABASE_URL;
delete env.TEST_DATABASE_URL;
const prisma = spawn(process.execPath, [
  "node_modules/prisma/build/index.js",
  "migrate",
  "deploy",
  "--config",
  "prisma.config.ts",
], { cwd: root, env, stdio: "inherit", windowsHide: true });
const code = await new Promise((resolve, reject) => {
  prisma.once("error", reject);
  prisma.once("exit", (status, signal) => resolve(status ?? (signal ? 1 : 0)));
});
process.exitCode = code;
