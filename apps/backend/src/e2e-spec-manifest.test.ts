import { readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
// @ts-expect-error Untyped ESM manifest helper
import { DB_BACKED_E2E_SPECS, DB_FREE_E2E_SPECS, resolveMandatoryE2eSpecs } from "../../../scripts/e2e-spec-manifest.mjs";

describe("PRX-01 mandatory E2E spec discovery completeness", () => {
  it("classifies every actual tests/e2e/*.spec.ts file including home-experience-v2.spec.ts without overlap", async () => {
    const e2eDir = fileURLToPath(new URL("../../../tests/e2e", import.meta.url));
    const discovered = (await readdir(e2eDir))
      .filter((entry) => entry.endsWith(".spec.ts"))
      .sort()
      .map((entry) => `tests/e2e/${entry}`);

    const dbFree = resolveMandatoryE2eSpecs(discovered, { useTestDatabase: false });
    const dbBacked = resolveMandatoryE2eSpecs(discovered, { useTestDatabase: true });

    expect(dbFree).toContain("tests/e2e/home-experience-v2.spec.ts");
    expect(dbFree).not.toContain("tests/e2e/reports-persistence.spec.ts");
    expect(dbFree).not.toContain("tests/e2e/products-catalog.spec.ts");
    expect(dbBacked).toEqual([...DB_BACKED_E2E_SPECS]);
    expect(new Set([...dbFree, ...dbBacked])).toEqual(new Set(discovered));
  });

  it("fails closed when an unclassified spec exists on disk", () => {
    const discovered = [...DB_FREE_E2E_SPECS, ...DB_BACKED_E2E_SPECS, "tests/e2e/new-unclassified.spec.ts"];
    expect(() => resolveMandatoryE2eSpecs(discovered, { useTestDatabase: false })).toThrow(/unclassified mandatory spec/i);
  });

  it("fails closed when a classified spec is missing on disk", () => {
    const discovered = [...DB_FREE_E2E_SPECS.slice(1), ...DB_BACKED_E2E_SPECS];
    expect(() => resolveMandatoryE2eSpecs(discovered, { useTestDatabase: false })).toThrow(/missing on disk/i);
  });

  it("fails closed when a spec is ambiguously classified in both profiles", () => {
    const discovered = [...DB_FREE_E2E_SPECS, ...DB_BACKED_E2E_SPECS];
    expect(() =>
      resolveMandatoryE2eSpecs(discovered, {
        useTestDatabase: false,
        dbFreeSpecs: [...DB_FREE_E2E_SPECS, "tests/e2e/reports-persistence.spec.ts"],
        dbBackedSpecs: [...DB_BACKED_E2E_SPECS],
      }),
    ).toThrow(/ambiguously or doubly classified/i);
  });
});
