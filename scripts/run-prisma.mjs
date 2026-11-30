import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TextDecoder } from "node:util";
import { spawn } from "node:child_process";
import { Client } from "pg";

const root = fileURLToPath(new URL("../", import.meta.url));

const TARGETS = {
  dev: {
    host: "127.0.0.1",
    port: 55432,
    database: "pronexia_dev",
    otherDatabase: "pronexia_test",
    user: "pronexia_dev_migrator",
    appUser: "pronexia_dev_app",
  },
  test: {
    host: "127.0.0.1",
    port: 55432,
    database: "pronexia_test",
    otherDatabase: "pronexia_dev",
    user: "pronexia_test_migrator",
    appUser: "pronexia_test_app",
  },
};

const TABLE_PRIVILEGES = ["SELECT", "INSERT", "UPDATE", "DELETE", "TRUNCATE", "REFERENCES", "TRIGGER", "MAINTAIN"];

function hash(script) {
  const digest = createHash("sha256").update(script, "utf8").digest();
  return {
    current: digest.toString("hex"),
    legacy: [...digest].map((byte) => byte.toString(16)).join(""),
  };
}

/** Return current and legacy per-byte checksum candidates for the installed Schema Engine's script variants. */
export function migrationChecksumCandidates(script) {
  const variants = [script, script.replace(/\r\n/g, "\n"), script.replace(/\n/g, "\r\n")];
  return [...new Set(variants.flatMap((variant) => {
    const { current, legacy } = hash(variant);
    return [current, legacy];
  }))];
}

function checksumMatches(script, storedChecksum) {
  if (typeof storedChecksum !== "string" || !/^[0-9a-f]{1,64}$/.test(storedChecksum)) return false;
  return migrationChecksumCandidates(script).includes(storedChecksum);
}

export async function loadMigrationFiles() {
  const migrationRoot = path.join(root, "apps", "backend", "prisma", "migrations");
  const entries = await readdir(migrationRoot, { withFileTypes: true });
  const names = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  if (new Set(names).size !== names.length) throw new Error("Refusing migration: duplicate migration directory names");
  const migrations = [];
  for (const name of names) {
    const bytes = await readFile(path.join(migrationRoot, name, "migration.sql"));
    const script = decodeMigrationSql(bytes);
    migrations.push({ name, script });
  }
  return migrations;
}

/** Decode migration bytes like Rust read_to_string: strict UTF-8 and BOM retained. */
export function decodeMigrationSql(bytes) {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new Error("Refusing migration: migration SQL is not valid UTF-8");
  }
}

function parseMigrationTimestamp(value, migrationName, field) {
  const timestamp = value instanceof Date ? value.getTime() : Number.NaN;
  if (!Number.isFinite(timestamp)) {
    throw new Error(`Refusing migration: migration ${migrationName} has an invalid ${field} timestamp`);
  }
  return timestamp;
}

/** Validate a Prisma ledger as an exact prefix of the checked-in migration sequence. */
export function validateMigrationHistory({ migrations, rows, ledgerExists, publicObjectCount }) {
  const names = migrations.map((migration) => migration.name);
  if (new Set(names).size !== names.length) throw new Error("Refusing migration: duplicate migration files are present");

  const extraObjects = Number(publicObjectCount);
  if (!Number.isSafeInteger(extraObjects) || extraObjects < 0) {
    throw new Error("Refusing migration: PostgreSQL returned an invalid public object count");
  }
  if (!ledgerExists) {
    if (rows.length !== 0 || extraObjects !== 0) {
      throw new Error("Refusing migration: a missing migration ledger is allowed only in an empty public schema");
    }
    return { applied: [], pending: names };
  }
  if (rows.length === 0 && extraObjects !== 0) {
    throw new Error("Refusing migration: an empty migration ledger has unexpected public objects");
  }

  const seen = new Set();
  for (const row of rows) {
    if (seen.has(row.migration_name)) throw new Error("Refusing migration: duplicate migration history rows exist");
    seen.add(row.migration_name);
    if (!names.includes(row.migration_name)) throw new Error(`Refusing migration: unknown migration history entry ${row.migration_name}`);
  }

  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    const migration = migrations[index];
    if (!migration || row.migration_name !== migration.name) {
      throw new Error("Refusing migration: applied migration history is not a canonical prefix");
    }
    if (row.rolled_back_at != null) throw new Error(`Refusing migration: migration ${row.migration_name} was rolled back`);
    if (row.finished_at == null) throw new Error(`Refusing migration: migration ${row.migration_name} is unfinished or incomplete`);
    if (!Number.isInteger(row.applied_steps_count) || row.applied_steps_count <= 0) {
      throw new Error(`Refusing migration: migration ${row.migration_name} has an invalid applied step count`);
    }
    const startedAt = parseMigrationTimestamp(row.started_at, row.migration_name, "started_at");
    const finishedAt = parseMigrationTimestamp(row.finished_at, row.migration_name, "finished_at");
    if (row.timestamps_ordered === false || finishedAt < startedAt) {
      throw new Error(`Refusing migration: migration ${row.migration_name} finished before it started`);
    }
    if (row.logs != null) throw new Error(`Refusing migration: migration ${row.migration_name} has failure logs`);
    if (!checksumMatches(migration.script, row.checksum)) {
      throw new Error(`Refusing migration: checksum mismatch for ${row.migration_name}`);
    }
  }

  return { applied: rows.map((row) => row.migration_name), pending: names.slice(rows.length) };
}

function exactRunPrivileges(value) {
  return value && typeof value === "object" &&
    TABLE_PRIVILEGES.every((privilege) => Boolean(value[privilege]) === ["SELECT", "INSERT", "DELETE"].includes(privilege));
}

/** Validate identity, role grants, and ledger relation kind before reading ledger rows. */
export function assertMigrationTargetBeforeHistory(snapshot, { environment }) {
  const expected = TARGETS[environment];
  if (!expected) throw new Error("Refusing migration: unsupported environment");
  const host = snapshot.host?.split("/")[0];
  if (snapshot.database !== expected.database || snapshot.user_name !== expected.user ||
      host !== expected.host || Number(snapshot.port) !== expected.port ||
      snapshot.is_superuser || snapshot.can_create_db || snapshot.can_create_role ||
      !snapshot.can_connect_target || snapshot.can_connect_other || !snapshot.can_create_schema ||
      !snapshot.app_role_exists || snapshot.app_is_superuser || snapshot.app_can_create_db ||
      snapshot.app_can_create_role || !snapshot.app_can_connect_target ||
      snapshot.app_can_connect_other || snapshot.app_can_create_schema) {
    throw new Error("Refusing migration: PostgreSQL identity or role privileges do not match the isolated target");
  }
  if (snapshot.app_has_ledger_privilege || snapshot.public_has_ledger_grant) {
    throw new Error("Refusing migration: application or PUBLIC has privileges on _prisma_migrations");
  }
  if (snapshot.has_unsafe_table_default_acl || snapshot.has_unsafe_sequence_default_acl) {
    throw new Error("Refusing migration: migrator default ACLs grant application, inherited role, or PUBLIC access");
  }
  if (snapshot.ledger_exists && !snapshot.ledger_is_table) {
    throw new Error("Refusing migration: _prisma_migrations is not a table");
  }
}

/** Pure fail-closed policy validator, also exercised by the isolated unit suite. */
export function assertSafeMigrationTarget(snapshot, { environment, migrations, rows }) {
  assertMigrationTargetBeforeHistory(snapshot, { environment });
  const history = validateMigrationHistory({
    migrations,
    rows,
    ledgerExists: Boolean(snapshot.ledger_exists),
    publicObjectCount: snapshot.public_object_count,
  });
  if (snapshot.experiment_runs_exists) {
    if (!snapshot.experiment_runs_is_table || !exactRunPrivileges(snapshot.app_run_privileges) ||
        snapshot.app_has_run_column_update || snapshot.app_has_run_column_references ||
        snapshot.public_has_run_grant || snapshot.app_has_public_sequence_privilege) {
      throw new Error("Refusing migration: application privileges on experiment_runs or public sequences are unsafe");
    }
  } else if (history.applied.length > 0) {
    throw new Error("Refusing migration: applied history exists but public.experiment_runs is missing");
  }
  return history;
}

function readMigrationUrl(environment) {
  const key = environment === "test" ? "TEST_MIGRATION_DATABASE_URL" : "MIGRATION_DATABASE_URL";
  const expected = TARGETS[environment];
  const raw = process.env[key];
  if (!raw) throw new Error(`Refusing migration: ${key} is required`);
  try {
    const url = new URL(raw);
    if (["postgres:", "postgresql:"].includes(url.protocol) && url.hostname === expected.host &&
        url.port === String(expected.port) && decodeURIComponent(url.pathname) === `/${expected.database}` &&
        decodeURIComponent(url.username) === expected.user && !url.hash &&
        [...url.searchParams.entries()].every(([name, value]) => name === "schema" && value === "public")) {
      return raw;
    }
  } catch {
    // A malformed URL receives the same redacted error as the wrong target.
  }
  throw new Error(`Refusing migration: ${key} must target ${expected.user} on ${expected.host}:${expected.port}/${expected.database}`);
}

const PREFLIGHT_SQL = `
  WITH target AS (
    SELECT to_regclass('public._prisma_migrations') AS ledger_oid,
           to_regclass('public.experiment_runs') AS runs_oid,
           (SELECT oid FROM pg_roles WHERE rolname = $3) AS app_oid,
           (SELECT oid FROM pg_roles WHERE rolname = current_user) AS migrator_oid,
           (SELECT oid FROM pg_namespace WHERE nspname = 'public') AS public_oid
  ), public_objects AS (
    SELECT c.oid FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace CROSS JOIN target t
     WHERE n.nspname = 'public' AND c.relkind IN ('r','p','v','m','S','f') AND c.oid IS DISTINCT FROM t.ledger_oid
    UNION ALL
    SELECT p.oid FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public'
    UNION ALL
    SELECT ty.oid FROM pg_type ty JOIN pg_namespace n ON n.oid = ty.typnamespace CROSS JOIN target t
     WHERE n.nspname = 'public' AND ty.typrelid = 0 AND ty.typtype <> 'p'
       AND NOT EXISTS (
         SELECT 1 FROM pg_type ledger_row_type
          WHERE ledger_row_type.typrelid = t.ledger_oid AND ledger_row_type.typarray = ty.oid
       )
    UNION ALL
    SELECT o.oid FROM pg_operator o JOIN pg_namespace n ON n.oid = o.oprnamespace WHERE n.nspname = 'public'
    UNION ALL
    SELECT o.oid FROM pg_opclass o JOIN pg_namespace n ON n.oid = o.opcnamespace WHERE n.nspname = 'public'
    UNION ALL
    SELECT o.oid FROM pg_opfamily o JOIN pg_namespace n ON n.oid = o.opfnamespace WHERE n.nspname = 'public'
    UNION ALL
    SELECT c.oid FROM pg_collation c JOIN pg_namespace n ON n.oid = c.collnamespace WHERE n.nspname = 'public'
    UNION ALL
    SELECT c.oid FROM pg_conversion c JOIN pg_namespace n ON n.oid = c.connamespace WHERE n.nspname = 'public'
    UNION ALL
    SELECT c.oid FROM pg_ts_config c JOIN pg_namespace n ON n.oid = c.cfgnamespace WHERE n.nspname = 'public'
    UNION ALL
    SELECT d.oid FROM pg_ts_dict d JOIN pg_namespace n ON n.oid = d.dictnamespace WHERE n.nspname = 'public'
    UNION ALL
    SELECT p.oid FROM pg_ts_parser p JOIN pg_namespace n ON n.oid = p.prsnamespace WHERE n.nspname = 'public'
    UNION ALL
    SELECT t.oid FROM pg_ts_template t JOIN pg_namespace n ON n.oid = t.tmplnamespace WHERE n.nspname = 'public'
    UNION ALL
    SELECT s.oid FROM pg_statistic_ext s JOIN pg_namespace n ON n.oid = s.stxnamespace WHERE n.nspname = 'public'
  )
  SELECT current_database() AS database,
         current_user AS user_name,
         inet_server_addr()::text AS host,
         inet_server_port() AS port,
         role.rolsuper AS is_superuser,
         role.rolcreatedb AS can_create_db,
         role.rolcreaterole AS can_create_role,
         has_database_privilege(current_user, $1, 'CONNECT') AS can_connect_target,
         has_database_privilege(current_user, $2, 'CONNECT') AS can_connect_other,
         has_schema_privilege(current_user, 'public', 'CREATE') AS can_create_schema,
         (target.app_oid IS NOT NULL) AS app_role_exists,
         COALESCE((SELECT r.rolsuper FROM pg_roles r WHERE r.oid = target.app_oid), true) AS app_is_superuser,
         COALESCE((SELECT r.rolcreatedb FROM pg_roles r WHERE r.oid = target.app_oid), true) AS app_can_create_db,
         COALESCE((SELECT r.rolcreaterole FROM pg_roles r WHERE r.oid = target.app_oid), true) AS app_can_create_role,
         COALESCE(has_database_privilege(target.app_oid, $1, 'CONNECT'), false) AS app_can_connect_target,
         COALESCE(has_database_privilege(target.app_oid, $2, 'CONNECT'), true) AS app_can_connect_other,
         COALESCE(has_schema_privilege(target.app_oid, 'public', 'CREATE'), true) AS app_can_create_schema,
         (target.ledger_oid IS NOT NULL) AS ledger_exists,
         (SELECT c.relkind IN ('r','p') FROM pg_class c WHERE c.oid = target.ledger_oid) AS ledger_is_table,
         (target.runs_oid IS NOT NULL) AS experiment_runs_exists,
         (SELECT c.relkind IN ('r','p') FROM pg_class c WHERE c.oid = target.runs_oid) AS experiment_runs_is_table,
         (SELECT count(*)::int FROM public_objects) AS public_object_count,
         COALESCE(
           has_table_privilege(target.app_oid, target.ledger_oid, 'SELECT') OR
           has_table_privilege(target.app_oid, target.ledger_oid, 'INSERT') OR
           has_table_privilege(target.app_oid, target.ledger_oid, 'UPDATE') OR
           has_table_privilege(target.app_oid, target.ledger_oid, 'DELETE') OR
           has_table_privilege(target.app_oid, target.ledger_oid, 'TRUNCATE') OR
           has_table_privilege(target.app_oid, target.ledger_oid, 'REFERENCES') OR
           has_table_privilege(target.app_oid, target.ledger_oid, 'TRIGGER') OR
           has_table_privilege(target.app_oid, target.ledger_oid, 'MAINTAIN') OR
           has_any_column_privilege(target.app_oid, target.ledger_oid, 'SELECT') OR
           has_any_column_privilege(target.app_oid, target.ledger_oid, 'INSERT') OR
           has_any_column_privilege(target.app_oid, target.ledger_oid, 'UPDATE') OR
           has_any_column_privilege(target.app_oid, target.ledger_oid, 'REFERENCES'), false
         ) AS app_has_ledger_privilege,
         EXISTS (
           SELECT 1 FROM pg_class c CROSS JOIN LATERAL aclexplode(COALESCE(c.relacl, acldefault('r', c.relowner))) a
            WHERE c.oid = target.ledger_oid AND a.grantee = 0
           UNION ALL
           SELECT 1 FROM pg_attribute att CROSS JOIN LATERAL aclexplode(att.attacl) a
            WHERE att.attrelid = target.ledger_oid AND att.attnum > 0 AND NOT att.attisdropped AND a.grantee = 0
         ) AS public_has_ledger_grant,
         EXISTS (
           SELECT 1 FROM pg_default_acl d CROSS JOIN LATERAL aclexplode(d.defaclacl) a
            WHERE d.defaclrole = target.migrator_oid AND d.defaclobjtype = 'r'
              AND d.defaclnamespace IN (0, target.public_oid)
              AND CASE WHEN a.grantee = 0 THEN true
                       WHEN a.grantee = target.app_oid THEN true
                       ELSE pg_has_role(target.app_oid, a.grantee, 'USAGE') END
         ) AS has_unsafe_table_default_acl,
         EXISTS (
           SELECT 1 FROM pg_default_acl d CROSS JOIN LATERAL aclexplode(d.defaclacl) a
            WHERE d.defaclrole = target.migrator_oid AND d.defaclobjtype = 'S'
              AND d.defaclnamespace IN (0, target.public_oid)
              AND CASE WHEN a.grantee = 0 THEN true
                       WHEN a.grantee = target.app_oid THEN true
                       ELSE pg_has_role(target.app_oid, a.grantee, 'USAGE') END
         ) AS has_unsafe_sequence_default_acl,
         jsonb_build_object(
           'SELECT', COALESCE(has_table_privilege(target.app_oid, target.runs_oid, 'SELECT'), false),
           'INSERT', COALESCE(has_table_privilege(target.app_oid, target.runs_oid, 'INSERT'), false),
           'UPDATE', COALESCE(has_table_privilege(target.app_oid, target.runs_oid, 'UPDATE'), false),
           'DELETE', COALESCE(has_table_privilege(target.app_oid, target.runs_oid, 'DELETE'), false),
           'TRUNCATE', COALESCE(has_table_privilege(target.app_oid, target.runs_oid, 'TRUNCATE'), false),
           'REFERENCES', COALESCE(has_table_privilege(target.app_oid, target.runs_oid, 'REFERENCES'), false),
           'TRIGGER', COALESCE(has_table_privilege(target.app_oid, target.runs_oid, 'TRIGGER'), false),
           'MAINTAIN', COALESCE(has_table_privilege(target.app_oid, target.runs_oid, 'MAINTAIN'), false)
         ) AS app_run_privileges,
         COALESCE(has_any_column_privilege(target.app_oid, target.runs_oid, 'UPDATE'), false) AS app_has_run_column_update,
         COALESCE(has_any_column_privilege(target.app_oid, target.runs_oid, 'REFERENCES'), false) AS app_has_run_column_references,
         EXISTS (
           SELECT 1 FROM pg_class c CROSS JOIN LATERAL aclexplode(COALESCE(c.relacl, acldefault('r', c.relowner))) a
            WHERE c.oid = target.runs_oid AND a.grantee = 0
           UNION ALL
           SELECT 1 FROM pg_attribute att CROSS JOIN LATERAL aclexplode(att.attacl) a
            WHERE att.attrelid = target.runs_oid AND att.attnum > 0 AND NOT att.attisdropped AND a.grantee = 0
         ) AS public_has_run_grant,
         EXISTS (
           SELECT 1 FROM pg_class c
            WHERE c.relnamespace = target.public_oid AND c.relkind = 'S'
              AND (has_sequence_privilege(target.app_oid, c.oid, 'USAGE') OR
                   has_sequence_privilege(target.app_oid, c.oid, 'SELECT') OR
                   has_sequence_privilege(target.app_oid, c.oid, 'UPDATE'))
         ) AS app_has_public_sequence_privilege
    FROM pg_roles role CROSS JOIN target
   WHERE role.rolname = current_user
`;

export async function preflight(connectionString, environment, migrations) {
  const expected = TARGETS[environment];
  if (!expected) throw new Error("Refusing migration: unsupported environment");
  const client = new Client({ connectionString, connectionTimeoutMillis: 3000 });
  try {
    await client.connect();
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const result = await client.query(PREFLIGHT_SQL, [expected.database, expected.otherDatabase, expected.appUser]);
    const snapshot = result.rows[0];
    if (!snapshot) throw new Error("Refusing migration: unable to verify PostgreSQL role identity");
    assertMigrationTargetBeforeHistory(snapshot, { environment });
    const rows = snapshot.ledger_exists
      ? (await client.query(`
          SELECT migration_name, checksum, started_at, finished_at, finished_at >= started_at AS timestamps_ordered,
                 rolled_back_at, applied_steps_count, logs
            FROM public._prisma_migrations
           ORDER BY started_at, migration_name
        `)).rows
      : [];
    const history = assertSafeMigrationTarget(snapshot, { environment, migrations, rows });
    await client.query("COMMIT");
    return { snapshot, history };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    await client.end().catch(() => undefined);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const [environment] = args;
  if (args.length !== 3 || !Object.hasOwn(TARGETS, environment) || args[1] !== "migrate" || args[2] !== "deploy") {
    throw new Error("Usage: node scripts/run-prisma.mjs <dev|test> migrate deploy");
  }

  const migrationUrl = readMigrationUrl(environment);
  const migrations = await loadMigrationFiles();
  const { history } = await preflight(migrationUrl, environment, migrations);
  console.log(`Migration preflight passed: isolated ${TARGETS[environment].database}, ${history.applied.length} canonical migrations applied, ${history.pending.length} pending.`);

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
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
