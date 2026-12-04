import { Client } from "pg";

const EXPECTED_HOST = "127.0.0.1";
const EXPECTED_PORT = 55432;
const EXPECTED_DATABASE = "pronexia_test";
const EXPECTED_MIGRATOR = "pronexia_test_migrator";
type AppPrivilegeSnapshot = {
  database: string;
  user_name: string;
  host: string | null;
  port: number;
  is_superuser: boolean;
  can_create_db: boolean;
  can_create_role: boolean;
  can_connect_test: boolean;
  can_connect_dev: boolean;
  can_create_schema: boolean;
  ledger_exists: boolean;
  ledger_is_table: boolean | null;
  app_has_ledger_privilege: boolean;
  public_has_ledger_grant: boolean;
  has_unsafe_table_default_acl: boolean;
  has_unsafe_sequence_default_acl: boolean;
  experiment_runs_exists: boolean;
  experiment_runs_is_table: boolean | null;
  can_select_records: boolean;
  can_insert_records: boolean;
  can_update_records: boolean;
  can_delete_records: boolean;
  can_truncate_records: boolean;
  can_reference_records: boolean;
  can_trigger_records: boolean;
  can_maintain_records: boolean;
  has_column_update: boolean;
  has_column_references: boolean;
  public_has_run_grant: boolean;
  app_has_public_sequence_privilege: boolean;
  products_exists?: boolean;
  products_is_table?: boolean | null;
  can_select_products?: boolean;
  can_insert_products?: boolean;
  can_update_products?: boolean;
  can_delete_products?: boolean;
  can_truncate_products?: boolean;
  can_reference_products?: boolean;
  can_trigger_products?: boolean;
  can_maintain_products?: boolean;
  can_update_immutable_product_cols?: boolean;
  public_has_products_grant?: boolean;
};

export function assertTestDatabaseUrl(connectionString: string, expectedUser: string): URL {
  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error("Test database URL is invalid");
  }
  const database = decodeURIComponent(url.pathname.replace(/^\//, ""));
  const user = decodeURIComponent(url.username);
  if (
    !["postgresql:", "postgres:"].includes(url.protocol) ||
    url.hostname !== EXPECTED_HOST ||
    url.port !== String(EXPECTED_PORT) ||
    database !== EXPECTED_DATABASE ||
    user !== expectedUser ||
    url.hash !== "" ||
    [...url.searchParams.entries()].some(([key, value]) => key !== "schema" || value !== "public")
  ) {
    throw new Error("Refusing database access: URL is not the isolated pronexia_test target");
  }
  return url;
}

/** Pure application-role policy check; it intentionally never inspects migration rows. */
export function assertTestDatabasePrivileges(row: AppPrivilegeSnapshot | undefined, expectedUser: string): void {
  if (
    !row ||
    row.database !== EXPECTED_DATABASE ||
    row.user_name !== expectedUser ||
    row.host?.split("/")[0] !== EXPECTED_HOST ||
    row.port !== EXPECTED_PORT ||
    row.is_superuser || row.can_create_db || row.can_create_role ||
    !row.can_connect_test || row.can_connect_dev || row.can_create_schema
  ) {
    throw new Error("Refusing database access: connected PostgreSQL identity or privileges do not match the isolated test target");
  }
  if (
    !row.ledger_exists || !row.ledger_is_table ||
    row.app_has_ledger_privilege || row.public_has_ledger_grant ||
    row.has_unsafe_table_default_acl || row.has_unsafe_sequence_default_acl
  ) {
    throw new Error("Refusing database access: migration ledger or migrator default ACL privileges are unsafe");
  }
  if (
    !row.experiment_runs_exists || !row.experiment_runs_is_table ||
    !row.can_select_records || !row.can_insert_records || row.can_update_records ||
    !row.can_delete_records || row.can_truncate_records || row.can_reference_records ||
    row.can_trigger_records || row.can_maintain_records || row.has_column_update ||
    row.has_column_references || row.public_has_run_grant || row.app_has_public_sequence_privilege
  ) {
    throw new Error("Refusing database access: isolated test app role does not have exactly the expected experiment_runs privileges");
  }
  if (row.products_exists !== undefined) {
    if (
      !row.products_exists || !row.products_is_table ||
      !row.can_select_products || !row.can_insert_products || row.can_update_products ||
      row.can_delete_products || row.can_truncate_products || row.can_reference_products ||
      row.can_trigger_products || row.can_maintain_products ||
      row.can_update_immutable_product_cols || row.public_has_products_grant
    ) {
      throw new Error("Refusing database access: isolated test app role does not have exactly the expected products privileges");
    }
  }
}

export async function verifyIsolatedTestTarget(connectionString: string, expectedUser: string): Promise<void> {
  assertTestDatabaseUrl(connectionString, expectedUser);
  const client = new Client({ connectionString, connectionTimeoutMillis: 3000 });
  try {
    await client.connect();
    const result = await client.query<AppPrivilegeSnapshot>(`
      WITH target AS (
        SELECT to_regclass('public._prisma_migrations') AS ledger_oid,
               to_regclass('public.experiment_runs') AS runs_oid,
               to_regclass('public.products') AS products_oid,
               (SELECT oid FROM pg_roles WHERE rolname = current_user) AS app_oid,
               (SELECT oid FROM pg_roles WHERE rolname = '${EXPECTED_MIGRATOR}') AS migrator_oid,
               (SELECT oid FROM pg_namespace WHERE nspname = 'public') AS public_oid
      )
      SELECT current_database() AS database,
             current_user AS user_name,
             inet_server_addr()::text AS host,
             inet_server_port() AS port,
             role.rolsuper AS is_superuser,
             role.rolcreatedb AS can_create_db,
             role.rolcreaterole AS can_create_role,
             has_database_privilege(current_user, 'pronexia_test', 'CONNECT') AS can_connect_test,
             has_database_privilege(current_user, 'pronexia_dev', 'CONNECT') AS can_connect_dev,
             has_schema_privilege(current_user, 'public', 'CREATE') AS can_create_schema,
             (target.ledger_oid IS NOT NULL) AS ledger_exists,
             (SELECT c.relkind IN ('r','p') FROM pg_class c WHERE c.oid = target.ledger_oid) AS ledger_is_table,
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
             (target.runs_oid IS NOT NULL) AS experiment_runs_exists,
             (SELECT c.relkind IN ('r','p') FROM pg_class c WHERE c.oid = target.runs_oid) AS experiment_runs_is_table,
             COALESCE(has_table_privilege(target.app_oid, target.runs_oid, 'SELECT'), false) AS can_select_records,
             COALESCE(has_table_privilege(target.app_oid, target.runs_oid, 'INSERT'), false) AS can_insert_records,
             COALESCE(has_table_privilege(target.app_oid, target.runs_oid, 'UPDATE'), false) AS can_update_records,
             COALESCE(has_table_privilege(target.app_oid, target.runs_oid, 'DELETE'), false) AS can_delete_records,
             COALESCE(has_table_privilege(target.app_oid, target.runs_oid, 'TRUNCATE'), false) AS can_truncate_records,
             COALESCE(has_table_privilege(target.app_oid, target.runs_oid, 'REFERENCES'), false) AS can_reference_records,
             COALESCE(has_table_privilege(target.app_oid, target.runs_oid, 'TRIGGER'), false) AS can_trigger_records,
             COALESCE(has_table_privilege(target.app_oid, target.runs_oid, 'MAINTAIN'), false) AS can_maintain_records,
             COALESCE(has_any_column_privilege(target.app_oid, target.runs_oid, 'UPDATE'), false) AS has_column_update,
             COALESCE(has_any_column_privilege(target.app_oid, target.runs_oid, 'REFERENCES'), false) AS has_column_references,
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
             ) AS app_has_public_sequence_privilege,
             (target.products_oid IS NOT NULL) AS products_exists,
             (SELECT c.relkind IN ('r','p') FROM pg_class c WHERE c.oid = target.products_oid) AS products_is_table,
             COALESCE(has_table_privilege(target.app_oid, target.products_oid, 'SELECT'), false) AS can_select_products,
             COALESCE(has_table_privilege(target.app_oid, target.products_oid, 'INSERT'), false) AS can_insert_products,
             COALESCE(has_table_privilege(target.app_oid, target.products_oid, 'UPDATE'), false) AS can_update_products,
             COALESCE(has_table_privilege(target.app_oid, target.products_oid, 'DELETE'), false) AS can_delete_products,
             COALESCE(has_table_privilege(target.app_oid, target.products_oid, 'TRUNCATE'), false) AS can_truncate_products,
             COALESCE(has_table_privilege(target.app_oid, target.products_oid, 'REFERENCES'), false) AS can_reference_products,
             COALESCE(has_table_privilege(target.app_oid, target.products_oid, 'TRIGGER'), false) AS can_trigger_products,
             COALESCE(has_table_privilege(target.app_oid, target.products_oid, 'MAINTAIN'), false) AS can_maintain_products,
             COALESCE(
               has_column_privilege(target.app_oid, target.products_oid, 'id', 'UPDATE') OR
               has_column_privilege(target.app_oid, target.products_oid, 'sku', 'UPDATE') OR
               has_column_privilege(target.app_oid, target.products_oid, 'source', 'UPDATE') OR
               has_column_privilege(target.app_oid, target.products_oid, 'seed_key', 'UPDATE') OR
               has_column_privilege(target.app_oid, target.products_oid, 'created_at', 'UPDATE'), false
             ) AS can_update_immutable_product_cols,
             EXISTS (
               SELECT 1 FROM pg_class c CROSS JOIN LATERAL aclexplode(COALESCE(c.relacl, acldefault('r', c.relowner))) a
                WHERE c.oid = target.products_oid AND a.grantee = 0
               UNION ALL
               SELECT 1 FROM pg_attribute att CROSS JOIN LATERAL aclexplode(att.attacl) a
                WHERE att.attrelid = target.products_oid AND att.attnum > 0 AND NOT att.attisdropped AND a.grantee = 0
             ) AS public_has_products_grant
        FROM pg_roles role CROSS JOIN target
       WHERE role.rolname = current_user
    `);
    assertTestDatabasePrivileges(result.rows[0], expectedUser);
  } finally {
    await client.end().catch(() => undefined);
  }
}

export type MigratorIdentitySnapshot = {
  database: string;
  user_name: string;
  host: string | null;
  port: number;
  is_superuser: boolean;
  can_create_db: boolean;
  can_create_role: boolean;
  can_connect_test: boolean;
  can_connect_dev: boolean;
};

/** Pure migrator-role identity check for isolated test cleanup. */
export function assertIsolatedTestMigratorIdentity(row: MigratorIdentitySnapshot | undefined): void {
  if (
    !row ||
    row.database !== EXPECTED_DATABASE ||
    row.user_name !== EXPECTED_MIGRATOR ||
    row.host?.split("/")[0] !== EXPECTED_HOST ||
    row.port !== EXPECTED_PORT ||
    row.is_superuser ||
    row.can_create_db ||
    row.can_create_role ||
    !row.can_connect_test ||
    row.can_connect_dev
  ) {
    throw new Error("Refusing migrator cleanup: connected PostgreSQL identity does not match isolated pronexia_test_migrator");
  }
}

/**
 * Validates TEST_MIGRATION_DATABASE_URL, verifies live PostgreSQL identity on
 * the same connection, and executes the callback only if the target is the
 * isolated pronexia_test database as non-superuser pronexia_test_migrator.
 */
export async function withVerifiedTestMigratorClient<T>(
  connectionString: string,
  operation: (client: Client) => Promise<T>,
): Promise<T> {
  assertTestDatabaseUrl(connectionString, EXPECTED_MIGRATOR);
  const client = new Client({ connectionString, connectionTimeoutMillis: 3000 });
  try {
    await client.connect();
    const result = await client.query<MigratorIdentitySnapshot>(`
      SELECT current_database() AS database,
             current_user AS user_name,
             inet_server_addr()::text AS host,
             inet_server_port() AS port,
             role.rolsuper AS is_superuser,
             role.rolcreatedb AS can_create_db,
             role.rolcreaterole AS can_create_role,
             has_database_privilege(current_user, 'pronexia_test', 'CONNECT') AS can_connect_test,
             has_database_privilege(current_user, 'pronexia_dev', 'CONNECT') AS can_connect_dev
        FROM pg_roles role
       WHERE role.rolname = current_user
    `);
    assertIsolatedTestMigratorIdentity(result.rows[0]);
    return await operation(client);
  } finally {
    await client.end().catch(() => undefined);
  }
}
