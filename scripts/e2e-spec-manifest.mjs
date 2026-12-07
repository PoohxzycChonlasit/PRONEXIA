export const DB_FREE_E2E_SPECS = Object.freeze([
  "tests/e2e/evaluation-lifecycle.spec.ts",
  "tests/e2e/reports-unavailable.spec.ts",
  "tests/e2e/design-system-workbench.spec.ts",
  "tests/e2e/home-experience-v2.spec.ts",
  "tests/e2e/products-catalog-availability.spec.ts",
  "tests/e2e/frontend-closure-theme.spec.ts",
  "tests/e2e/home-media-lifecycle.spec.ts",
]);

export const DB_BACKED_E2E_SPECS = Object.freeze([
  "tests/e2e/reports-persistence.spec.ts",
  "tests/e2e/products-catalog.spec.ts",
]);

/**
 * Validates that every mandatory E2E spec on disk is unambiguously classified
 * into exactly one profile (DB-free or DB-backed) and that no classified spec
 * is missing. Fails closed on any mismatch.
 */
export function resolveMandatoryE2eSpecs(
  discoveredSpecPaths,
  {
    useTestDatabase,
    dbFreeSpecs = DB_FREE_E2E_SPECS,
    dbBackedSpecs = DB_BACKED_E2E_SPECS,
  },
) {
  const seen = new Set();
  for (const spec of [...dbFreeSpecs, ...dbBackedSpecs]) {
    if (seen.has(spec)) {
      throw new Error(`E2E discovery refused: spec is ambiguously or doubly classified: ${spec}`);
    }
    seen.add(spec);
  }

  const discoveredSet = new Set(discoveredSpecPaths);
  const missing = [...seen].filter((spec) => !discoveredSet.has(spec));
  if (missing.length > 0) {
    throw new Error(`E2E discovery refused: classified mandatory spec(s) missing on disk: ${missing.join(", ")}`);
  }

  const unclassified = [...discoveredSet].filter((spec) => !seen.has(spec));
  if (unclassified.length > 0) {
    throw new Error(`E2E discovery refused: unclassified mandatory spec(s) found: ${unclassified.join(", ")}`);
  }

  return useTestDatabase ? [...dbBackedSpecs] : [...dbFreeSpecs];
}
