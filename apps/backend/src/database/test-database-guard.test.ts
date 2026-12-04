import { describe, expect, it, vi } from "vitest";
import {
  assertIsolatedTestMigratorIdentity,
  withVerifiedTestMigratorClient,
  type MigratorIdentitySnapshot,
} from "./test-database-guard.js";

const VALID_SNAPSHOT: MigratorIdentitySnapshot = {
  database: "pronexia_test",
  user_name: "pronexia_test_migrator",
  host: "127.0.0.1/32",
  port: 55432,
  is_superuser: false,
  can_create_db: false,
  can_create_role: false,
  can_connect_test: true,
  can_connect_dev: false,
};

describe("VI-002 migrator cleanup target guard", () => {
  it("accepts the exact isolated pronexia_test_migrator identity", () => {
    expect(() => assertIsolatedTestMigratorIdentity(VALID_SNAPSHOT)).not.toThrow();
  });

  it("rejects wrong database, role, host, port, superuser, or dev-connect privileges", () => {
    const unsafeCases: Array<Partial<MigratorIdentitySnapshot>> = [
      { database: "pronexia_dev" },
      { user_name: "pronexia_test_app" },
      { user_name: "pronexia_dev_migrator" },
      { host: "10.0.0.5/32" },
      { port: 5432 },
      { is_superuser: true },
      { can_create_db: true },
      { can_create_role: true },
      { can_connect_test: false },
      { can_connect_dev: true },
    ];
    for (const override of unsafeCases) {
      expect(() => assertIsolatedTestMigratorIdentity({ ...VALID_SNAPSHOT, ...override })).toThrow(
        /Refusing migrator cleanup/,
      );
    }
    expect(() => assertIsolatedTestMigratorIdentity(undefined)).toThrow(/Refusing migrator cleanup/);
  });

  it("rejects unsafe URLs before connecting or executing destructive SQL", async () => {
    const operation = vi.fn();
    const badUrls = [
      "postgresql://pronexia_dev_migrator:pw@127.0.0.1:55432/pronexia_dev?schema=public",
      "postgresql://pronexia_test_app:pw@127.0.0.1:55432/pronexia_test?schema=public",
      "postgresql://pronexia_test_migrator:pw@127.0.0.1:5432/pronexia_test?schema=public",
      "postgresql://pronexia_test_migrator:pw@localhost:55432/pronexia_test?schema=public",
      "postgresql://pronexia_test_migrator:pw@127.0.0.1:55432/pronexia_dev?schema=public",
      "not-a-url",
    ];
    for (const url of badUrls) {
      await expect(withVerifiedTestMigratorClient(url, operation)).rejects.toThrow();
    }
    expect(operation).not.toHaveBeenCalled();
  });
});
