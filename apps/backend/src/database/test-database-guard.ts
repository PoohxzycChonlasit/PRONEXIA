import { Client } from "pg";

const EXPECTED_HOST = "127.0.0.1";
const EXPECTED_PORT = 55432;
const EXPECTED_DATABASE = "pronexia_test";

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
    user !== expectedUser
  ) {
    throw new Error("Refusing database access: URL is not the isolated pronexia_test target");
  }
  return url;
}

export async function verifyIsolatedTestTarget(connectionString: string, expectedUser: string): Promise<void> {
  assertTestDatabaseUrl(connectionString, expectedUser);
  const client = new Client({ connectionString, connectionTimeoutMillis: 3000 });
  try {
    await client.connect();
    const result = await client.query<{
      database: string;
      user_name: string;
      host: string;
      port: number;
      is_superuser: boolean;
      can_create_db: boolean;
      can_create_role: boolean;
      can_connect_test: boolean;
      can_connect_dev: boolean;
      can_create_schema: boolean;
      can_select_records: boolean;
      can_insert_records: boolean;
      can_update_records: boolean;
      can_delete_records: boolean;
    }>(`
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
             has_table_privilege(current_user, 'public.experiment_runs', 'SELECT') AS can_select_records,
             has_table_privilege(current_user, 'public.experiment_runs', 'INSERT') AS can_insert_records,
             has_table_privilege(current_user, 'public.experiment_runs', 'UPDATE') AS can_update_records,
             has_table_privilege(current_user, 'public.experiment_runs', 'DELETE') AS can_delete_records
        FROM pg_roles AS role
       WHERE role.rolname = current_user
    `);
    const row = result.rows[0];
    if (
      !row ||
      row.database !== EXPECTED_DATABASE ||
      row.user_name !== expectedUser ||
      row.host?.split("/")[0] !== EXPECTED_HOST ||
      row.port !== EXPECTED_PORT ||
      row.is_superuser || row.can_create_db || row.can_create_role ||
      !row.can_connect_test || row.can_connect_dev
    ) {
      throw new Error("Refusing database access: connected PostgreSQL identity or privileges do not match the isolated test target");
    }
    if (expectedUser === "pronexia_test_app" && (
      row.can_create_schema ||
      !row.can_select_records || !row.can_insert_records ||
      row.can_update_records || !row.can_delete_records
    )) {
      throw new Error("Refusing database access: isolated test app role does not have the expected table privileges");
    }
  } finally {
    await client.end().catch(() => undefined);
  }
}
