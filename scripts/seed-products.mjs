import { Client } from "pg";

export const SEED_PRODUCTS = [
  { id: "10000000-0000-4000-8000-000000000001", seedKey: "f02-v1:TEE-001", sku: "TEE-001", name: "Classic Cotton Tee", category: "T-Shirts", unitPriceSatang: "200000", unitCostSatang: "130000" },
  { id: "10000000-0000-4000-8000-000000000002", seedKey: "f02-v1:TEE-002", sku: "TEE-002", name: "Oversized Graphic Tee", category: "T-Shirts", unitPriceSatang: "89000", unitCostSatang: "42000" },
  { id: "10000000-0000-4000-8000-000000000003", seedKey: "f02-v1:DEN-001", sku: "DEN-001", name: "Straight Denim", category: "Denim", unitPriceSatang: "249000", unitCostSatang: "145000" },
  { id: "10000000-0000-4000-8000-000000000004", seedKey: "f02-v1:DEN-002", sku: "DEN-002", name: "Selvedge Denim Jacket", category: "Denim", unitPriceSatang: "329000", unitCostSatang: "205000" },
  { id: "10000000-0000-4000-8000-000000000005", seedKey: "f02-v1:HOD-001", sku: "HOD-001", name: "Everyday Hoodie", category: "Hoodies", unitPriceSatang: "169000", unitCostSatang: "95000" },
  { id: "10000000-0000-4000-8000-000000000006", seedKey: "f02-v1:HOD-002", sku: "HOD-002", name: "Heavyweight Zip Hoodie", category: "Hoodies", unitPriceSatang: "229000", unitCostSatang: "135000" },
  { id: "10000000-0000-4000-8000-000000000007", seedKey: "f02-v1:SHR-001", sku: "SHR-001", name: "Oxford Shirt", category: "Shirts", unitPriceSatang: "159000", unitCostSatang: "85000" },
  { id: "10000000-0000-4000-8000-000000000008", seedKey: "f02-v1:SHR-002", sku: "SHR-002", name: "Linen Relaxed Shirt", category: "Shirts", unitPriceSatang: "189000", unitCostSatang: "105000" },
  { id: "10000000-0000-4000-8000-000000000009", seedKey: "f02-v1:TRS-001", sku: "TRS-001", name: "Tailored Trousers", category: "Trousers", unitPriceSatang: "219000", unitCostSatang: "125000" },
  { id: "10000000-0000-4000-8000-000000000010", seedKey: "f02-v1:TRS-002", sku: "TRS-002", name: "Cargo Trousers", category: "Trousers", unitPriceSatang: "179000", unitCostSatang: "102000" },
  { id: "10000000-0000-4000-8000-000000000011", seedKey: "f02-v1:ACC-001", sku: "ACC-001", name: "Canvas Tote", category: "Accessories", unitPriceSatang: "49000", unitCostSatang: "22000" },
  { id: "10000000-0000-4000-8000-000000000012", seedKey: "f02-v1:ACC-002", sku: "ACC-002", name: "Everyday Cap", category: "Accessories", unitPriceSatang: "59000", unitCostSatang: "26000" },
];

const TARGETS = {
  dev: { host: "127.0.0.1", port: 55432, database: "pronexia_dev", user: "pronexia_dev_app" },
  test: { host: "127.0.0.1", port: 55432, database: "pronexia_test", user: "pronexia_test_app" },
};

function readAppUrl(environment) {
  const key = environment === "test" ? "TEST_DATABASE_URL" : "DATABASE_URL";
  const expected = TARGETS[environment];
  const raw = process.env[key];
  if (!raw) throw new Error(`Refusing seed: ${key} is required`);
  const url = new URL(raw);
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    url.hostname !== expected.host ||
    url.port !== String(expected.port) ||
    decodeURIComponent(url.pathname) !== `/${expected.database}` ||
    decodeURIComponent(url.username) !== expected.user
  ) {
    throw new Error(`Refusing seed: ${key} must target ${expected.user} on ${expected.host}:${expected.port}/${expected.database}`);
  }
  return raw;
}

export async function runSeed(connectionString, expected) {
  const client = new Client({ connectionString, connectionTimeoutMillis: 3000 });
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(70200101)");
    const identity = await client.query(
      "SELECT current_database() AS db, current_user AS usr, to_regclass('public.products') AS products_oid",
    );
    const idRow = identity.rows[0];
    if (idRow.db !== expected.database || idRow.usr !== expected.user || !idRow.products_oid) {
      throw new Error(`Refusing seed: database identity or products table check failed (${idRow.db}/${idRow.usr})`);
    }

    let inserted = 0;
    let skipped = 0;
    for (const item of SEED_PRODUCTS) {
      const existing = await client.query(
        "SELECT id, sku, source, seed_key FROM public.products WHERE id = $1 OR sku = $2 OR seed_key = $3",
        [item.id, item.sku, item.seedKey],
      );
      if (existing.rows.length > 1) {
        throw new Error(`Seed conflict: multiple rows match ${item.sku}`);
      }
      if (existing.rows.length === 1) {
        const row = existing.rows[0];
        if (row.id !== item.id || row.sku !== item.sku || row.source !== "DEMO" || row.seed_key !== item.seedKey) {
          throw new Error(`Seed ownership conflict for ${item.sku}: existing row (${row.id}, ${row.sku}, ${row.source}, ${row.seed_key}) does not match seed`);
        }
        skipped += 1;
        continue;
      }
      await client.query(
        `INSERT INTO public.products (id, sku, name, category, unit_price_satang, unit_cost_satang, source, seed_key)
         VALUES ($1, $2, $3, $4, $5, $6, 'DEMO', $7)`,
        [item.id, item.sku, item.name, item.category, item.unitPriceSatang, item.unitCostSatang, item.seedKey],
      );
      inserted += 1;
    }

    await client.query("COMMIT");
    return { inserted, skipped, total: SEED_PRODUCTS.length };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    await client.end();
  }
}

if (process.argv[1]?.endsWith("seed-products.mjs")) {
  const environment = process.argv[2];
  if (environment !== "dev" && environment !== "test") {
    console.error("Usage: node scripts/seed-products.mjs <dev|test>");
    process.exit(1);
  }
  const url = readAppUrl(environment);
  const result = await runSeed(url, TARGETS[environment]);
  console.log(`Seed (${environment}) completed: inserted=${result.inserted}, skipped=${result.skipped}, total=${result.total}`);
}
