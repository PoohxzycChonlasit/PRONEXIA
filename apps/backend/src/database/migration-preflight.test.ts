import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
// @ts-expect-error The operational runner is plain JavaScript and has no declaration file.
import * as runner from "../../../../scripts/run-prisma.mjs";

import { assertTestDatabasePrivileges, assertTestDatabaseUrl } from "./test-database-guard.js";

const migrations = [
  { name: "20261129010000_create_experiment_runs", script: "CREATE TABLE experiment_runs;\n" },
  { name: "20261129011000_restrict_experiment_run_permissions", script: "REVOKE UPDATE ON experiment_runs;\n" },
  { name: "20261130010000_add_inverse_pricing_analysis_type", script: "ALTER TABLE experiment_runs;\n" },
];

function row(name: string, script: string, overrides: Record<string, unknown> = {}) {
  return {
    migration_name: name,
    checksum: runner.migrationChecksumCandidates(script)[0],
    started_at: new Date("2026-11-29T00:00:00.000Z"),
    finished_at: new Date("2026-11-30T00:00:00.000Z"),
    rolled_back_at: null,
    applied_steps_count: 1,
    logs: null,
    ...overrides,
  };
}

function safeRunnerSnapshot(overrides: Record<string, unknown> = {}) {
  return {
    database: "pronexia_dev",
    user_name: "pronexia_dev_migrator",
    host: "127.0.0.1",
    port: 55432,
    is_superuser: false,
    can_create_db: false,
    can_create_role: false,
    can_connect_target: true,
    can_connect_other: false,
    can_create_schema: true,
    app_role_exists: true,
    app_is_superuser: false,
    app_can_create_db: false,
    app_can_create_role: false,
    app_can_connect_target: true,
    app_can_connect_other: false,
    app_can_create_schema: false,
    ledger_exists: true,
    ledger_is_table: true,
    public_object_count: 0,
    app_has_ledger_privilege: false,
    public_has_ledger_grant: false,
    has_unsafe_table_default_acl: false,
    has_unsafe_sequence_default_acl: false,
    experiment_runs_exists: true,
    app_run_privileges: {
      SELECT: true,
      INSERT: true,
      UPDATE: false,
      DELETE: true,
      TRUNCATE: false,
      REFERENCES: false,
      TRIGGER: false,
      MAINTAIN: false,
    },
    app_has_run_column_update: false,
    app_has_run_column_references: false,
    public_has_run_grant: false,
    app_has_public_sequence_privilege: false,
    ...overrides,
  };
}

describe("Prisma migration preflight", () => {
  it("accepts raw and CRLF/LF Prisma checksum variants only", () => {
    const lf = "CREATE TABLE x;\nSELECT 1;\n";
    const crlf = lf.replace(/\n/g, "\r\n");
    const candidates = runner.migrationChecksumCandidates(lf);
    const crlfCandidates = runner.migrationChecksumCandidates(crlf);
    expect(candidates).toContain(crlfCandidates[0]);
    expect(crlfCandidates).toContain(candidates[0]);
    expect(candidates).toHaveLength(4);
    expect(crlfCandidates).toHaveLength(6);
    expect(candidates).not.toContain("a".repeat(64));
    const doubledCrLf = crlf.replace(/\n/g, "\r\n");
    expect(crlfCandidates).toContain(createHash("sha256").update(doubledCrLf, "utf8").digest("hex"));
    expect(runner.validateMigrationHistory({
      migrations: [{ name: "one", script: lf }],
      rows: [row("one", lf, { checksum: crlfCandidates[0] })],
      ledgerExists: true,
      publicObjectCount: 1,
    }).applied).toEqual(["one"]);
  });

  it("matches Prisma's legacy per-byte checksum when an internal byte has a zero high nibble", async () => {
    const [migration] = await runner.loadMigrationFiles();
    const canonicalLf = migration.script.replace(/\r\n/g, "\n");
    const digest = createHash("sha256").update(canonicalLf, "utf8").digest();
    expect(digest[1]).toBe(2);
    const legacyChecksum = [...digest].map((byte) => byte.toString(16)).join("");
    expect(runner.migrationChecksumCandidates(migration.script)).toContain(legacyChecksum);
    expect(runner.validateMigrationHistory({
      migrations: [migration],
      rows: [row(migration.name, migration.script, { checksum: legacyChecksum })],
      ledgerExists: true,
      publicObjectCount: 1,
    }).applied).toEqual([migration.name]);
  });

  it("accepts a canonical applied prefix and returns the pending suffix", () => {
    const history = [row(migrations[0].name, migrations[0].script), row(migrations[1].name, migrations[1].script)];
    expect(runner.validateMigrationHistory({ migrations, rows: history, ledgerExists: true, publicObjectCount: 1 })).toEqual({
      applied: migrations.slice(0, 2).map((migration) => migration.name),
      pending: [migrations[2].name],
    });
  });

  it("recognizes the current canonical dev prefix with the products catalog migration pending", async () => {
    const actualMigrations = await runner.loadMigrationFiles();
    expect(actualMigrations.map((migration: { name: string }) => migration.name)).toEqual([
      "20261129010000_create_experiment_runs",
      "20261129011000_restrict_experiment_run_permissions",
      "20261130010000_add_inverse_pricing_analysis_type",
      "20261201010000_add_sensitivity_analysis_type",
      "20261201020000_create_products_catalog",
    ]);
    const rows = actualMigrations.slice(0, 4).map((migration: { name: string; script: string }) => row(migration.name, migration.script));
    expect(runner.validateMigrationHistory({ migrations: actualMigrations, rows, ledgerExists: true, publicObjectCount: 1 })).toEqual({
      applied: actualMigrations.slice(0, 4).map((migration: { name: string }) => migration.name),
      pending: ["20261201020000_create_products_catalog"],
    });
    expect(runner.validateMigrationHistory({ migrations: actualMigrations, rows: [], ledgerExists: false, publicObjectCount: 0 })).toEqual({
      applied: [],
      pending: actualMigrations.map((migration: { name: string }) => migration.name),
    });
  });

  it("rejects a checksum outside all Prisma-normalized candidates", () => {
    expect(() => runner.validateMigrationHistory({
      migrations,
      rows: [row(migrations[0].name, migrations[0].script, { checksum: "a".repeat(64) })],
      ledgerExists: true,
      publicObjectCount: 1,
    })).toThrow(/checksum/i);
  });

  it("rejects the exact known historical test-ledger checksum", async () => {
    const [first] = await runner.loadMigrationFiles();
    expect(runner.migrationChecksumCandidates(first.script)).toContain("3002e3d220d342a65aa1f0ed473b292908370e13986841e119965b55227b0fe9");
    expect(() => runner.validateMigrationHistory({
      migrations: [first],
      rows: [row(first.name, first.script, { checksum: "f4001d97f2d5e2072c17f840278dd05d6445c781bcc04ba0fad417a64d5cb8ef" })],
      ledgerExists: true,
      publicObjectCount: 1,
    })).toThrow(/checksum/i);
  });

  it("rejects unknown, duplicate, non-prefix and incomplete migration history", () => {
    const first = row(migrations[0].name, migrations[0].script);
    const second = row(migrations[1].name, migrations[1].script);
    expect(() => runner.validateMigrationHistory({ migrations, rows: [row("unknown_migration", "x")], ledgerExists: true, publicObjectCount: 1 })).toThrow(/unknown/i);
    expect(() => runner.validateMigrationHistory({ migrations, rows: [first, first], ledgerExists: true, publicObjectCount: 1 })).toThrow(/duplicate/i);
    expect(() => runner.validateMigrationHistory({ migrations, rows: [second], ledgerExists: true, publicObjectCount: 1 })).toThrow(/prefix/i);
    expect(() => runner.validateMigrationHistory({ migrations, rows: [{ ...first, finished_at: null }], ledgerExists: true, publicObjectCount: 1 })).toThrow(/unfinished|incomplete/i);
    expect(() => runner.validateMigrationHistory({ migrations, rows: [{ ...first, logs: "migration failed" }], ledgerExists: true, publicObjectCount: 1 })).toThrow(/failed|logs/i);
    expect(() => runner.validateMigrationHistory({ migrations, rows: [{ ...first, rolled_back_at: "2026-11-30T00:00:00.000Z" }], ledgerExists: true, publicObjectCount: 1 })).toThrow(/rolled back/i);
  });

  it("rejects migration rows with empty steps or invalid chronology", () => {
    const first = row(migrations[0].name, migrations[0].script);
    expect(() => runner.validateMigrationHistory({ migrations, rows: [{ ...first, applied_steps_count: 0 }], ledgerExists: true, publicObjectCount: 1 })).toThrow(/step/i);
    expect(() => runner.validateMigrationHistory({ migrations, rows: [{ ...first, applied_steps_count: 1.5 }], ledgerExists: true, publicObjectCount: 1 })).toThrow(/step/i);
    expect(() => runner.validateMigrationHistory({ migrations, rows: [{ ...first, started_at: null }], ledgerExists: true, publicObjectCount: 1 })).toThrow(/timestamp|time/i);
    expect(() => runner.validateMigrationHistory({ migrations, rows: [{ ...first, started_at: "not-a-timestamp" }], ledgerExists: true, publicObjectCount: 1 })).toThrow(/timestamp|time/i);
    expect(() => runner.validateMigrationHistory({ migrations, rows: [{ ...first, finished_at: "not-a-timestamp" }], ledgerExists: true, publicObjectCount: 1 })).toThrow(/timestamp|time/i);
    expect(() => runner.validateMigrationHistory({ migrations, rows: [{ ...first, finished_at: new Date("2026-11-28T00:00:00.000Z") }], ledgerExists: true, publicObjectCount: 1 })).toThrow(/before|chronology|timestamp/i);
  });

  it("preserves a UTF-8 BOM and rejects malformed migration SQL bytes", () => {
    const bomBytes = new Uint8Array([0xef, 0xbb, 0xbf, 0x53, 0x45, 0x4c, 0x45, 0x43, 0x54]);
    const decoded = runner.decodeMigrationSql(bomBytes);
    expect(decoded.charCodeAt(0)).toBe(0xfeff);
    expect(decoded).toBe("\uFEFFSELECT");
    expect(() => runner.decodeMigrationSql(new Uint8Array([0xc3, 0x28]))).toThrow(/UTF-8/i);
  });

  it("allows a genuinely empty target with every migration pending", () => {
    expect(runner.validateMigrationHistory({ migrations, rows: [], ledgerExists: false, publicObjectCount: 0 })).toEqual({
      applied: [],
      pending: migrations.map((migration) => migration.name),
    });
  });

  it("allows an existing empty ledger only when no other public objects exist", () => {
    expect(runner.validateMigrationHistory({ migrations, rows: [], ledgerExists: true, publicObjectCount: 0 })).toEqual({
      applied: [],
      pending: migrations.map((migration) => migration.name),
    });
    expect(() => runner.validateMigrationHistory({ migrations, rows: [], ledgerExists: true, publicObjectCount: 1 })).toThrow(/unexpected public objects/i);
  });

  it("rejects missing-ledger databases that contain unexpected public objects", () => {
    expect(() => runner.validateMigrationHistory({ migrations, rows: [], ledgerExists: false, publicObjectCount: 1 })).toThrow(/empty|public object/i);
  });

  it("fails closed for wrong identity, cross-database access, app ledger grants, defaults and business-table privileges", () => {
    const rows = [row(migrations[0].name, migrations[0].script), row(migrations[1].name, migrations[1].script)];
    const base = safeRunnerSnapshot();
    expect(() => runner.assertSafeMigrationTarget({ ...base, user_name: "wrong_role" }, { environment: "dev", migrations, rows })).toThrow(/identity|target/i);
    expect(() => runner.assertSafeMigrationTarget({ ...base, can_connect_other: true }, { environment: "dev", migrations, rows })).toThrow(/privilege|database/i);
    expect(() => runner.assertSafeMigrationTarget({ ...base, app_can_connect_other: true }, { environment: "dev", migrations, rows })).toThrow(/privilege|database/i);
    expect(() => runner.assertSafeMigrationTarget({ ...base, app_has_ledger_privilege: true }, { environment: "dev", migrations, rows })).toThrow(/migration|prisma/i);
    expect(() => runner.assertSafeMigrationTarget({ ...base, public_has_ledger_grant: true }, { environment: "dev", migrations, rows })).toThrow(/migration|prisma/i);
    expect(() => runner.assertSafeMigrationTarget({ ...base, has_unsafe_table_default_acl: true }, { environment: "dev", migrations, rows })).toThrow(/default/i);
    expect(() => runner.assertSafeMigrationTarget({ ...base, has_unsafe_sequence_default_acl: true }, { environment: "dev", migrations, rows })).toThrow(/default/i);
    expect(() => runner.assertSafeMigrationTarget({ ...base, app_run_privileges: { ...base.app_run_privileges, UPDATE: true } }, { environment: "dev", migrations, rows })).toThrow(/experiment_runs|business table/i);
    expect(() => runner.assertSafeMigrationTarget({ ...base, app_has_run_column_references: true }, { environment: "dev", migrations, rows })).toThrow(/experiment_runs|business table/i);
    expect(() => runner.assertSafeMigrationTarget({ ...base, app_has_public_sequence_privilege: true }, { environment: "dev", migrations, rows })).toThrow(/sequence/i);
  });

  it("allows a safely isolated empty target through the complete preflight", () => {
    const snapshot = safeRunnerSnapshot({
      database: "pronexia_test",
      user_name: "pronexia_test_migrator",
      can_connect_target: true,
      ledger_exists: false,
      public_object_count: 0,
      experiment_runs_exists: false,
      app_run_privileges: { SELECT: false, INSERT: false, UPDATE: false, DELETE: false, TRUNCATE: false, REFERENCES: false, TRIGGER: false, MAINTAIN: false },
    });
    expect(runner.assertSafeMigrationTarget(snapshot, { environment: "test", migrations, rows: [] })).toEqual({
      applied: [],
      pending: migrations.map((migration) => migration.name),
    });
  });
});

describe("application database privilege guard", () => {
  function safeAppSnapshot(overrides: Record<string, unknown> = {}) {
    return {
      database: "pronexia_test",
      user_name: "pronexia_test_app",
      host: "127.0.0.1",
      port: 55432,
      is_superuser: false,
      can_create_db: false,
      can_create_role: false,
      can_connect_test: true,
      can_connect_dev: false,
      can_create_schema: false,
      ledger_exists: true,
      ledger_is_table: true,
      app_has_ledger_privilege: false,
      public_has_ledger_grant: false,
      has_unsafe_table_default_acl: false,
      has_unsafe_sequence_default_acl: false,
      experiment_runs_exists: true,
      experiment_runs_is_table: true,
      can_select_records: true,
      can_insert_records: true,
      can_update_records: false,
      can_delete_records: true,
      can_truncate_records: false,
      can_reference_records: false,
      can_trigger_records: false,
      can_maintain_records: false,
      has_column_update: false,
      has_column_references: false,
      public_has_run_grant: false,
      app_has_public_sequence_privilege: false,
      ...overrides,
    };
  }

  it("rejects test URLs that can override the verified target through query options", () => {
    expect(() => assertTestDatabaseUrl("postgresql://pronexia_test_app@127.0.0.1:55432/pronexia_test?schema=public", "pronexia_test_app")).not.toThrow();
    expect(() => assertTestDatabaseUrl("postgresql://pronexia_test_app@127.0.0.1:55432/pronexia_test?host=external", "pronexia_test_app")).toThrow(/isolated/i);
  });

  it("accepts only the isolated app role's expected effective privileges", () => {
    expect(() => assertTestDatabasePrivileges(safeAppSnapshot(), "pronexia_test_app")).not.toThrow();
  });

  it("rejects ledger, default ACL and business-table permission leaks without inspecting ledger rows", () => {
    const base = safeAppSnapshot();
    expect(() => assertTestDatabasePrivileges({ ...base, app_has_ledger_privilege: true }, "pronexia_test_app")).toThrow(/ledger/i);
    expect(() => assertTestDatabasePrivileges({ ...base, public_has_ledger_grant: true }, "pronexia_test_app")).toThrow(/ledger/i);
    expect(() => assertTestDatabasePrivileges({ ...base, has_unsafe_table_default_acl: true }, "pronexia_test_app")).toThrow(/default/i);
    expect(() => assertTestDatabasePrivileges({ ...base, has_unsafe_sequence_default_acl: true }, "pronexia_test_app")).toThrow(/default/i);
    expect(() => assertTestDatabasePrivileges({ ...base, can_update_records: true }, "pronexia_test_app")).toThrow(/expected|privilege/i);
    expect(() => assertTestDatabasePrivileges({ ...base, has_column_references: true }, "pronexia_test_app")).toThrow(/expected|privilege/i);
    expect(() => assertTestDatabasePrivileges({ ...base, can_truncate_records: true }, "pronexia_test_app")).toThrow(/expected|privilege/i);
    expect(() => assertTestDatabasePrivileges({ ...base, public_has_run_grant: true }, "pronexia_test_app")).toThrow(/expected|privilege/i);
  });
});
