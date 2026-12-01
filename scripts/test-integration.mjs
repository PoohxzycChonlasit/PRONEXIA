import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
if (!process.env.TEST_DATABASE_URL) {
  throw new Error("Required integration run refused: TEST_DATABASE_URL is missing");
}

const env = {
  ...process.env,
  PRONEXIA_REQUIRE_DB_INTEGRATION: "1",
  DATABASE_URL: "",
  MIGRATION_DATABASE_URL: "",
};
const vitest = spawn(process.execPath, [
  "node_modules/vitest/vitest.mjs",
  "run",
  "--config",
  "vitest.config.ts",
  "apps/backend/src/config.test.ts",
  "apps/backend/src/decisions/decisions.controller.test.ts",
  "apps/backend/src/engine/simulation.test.ts",
  "apps/backend/src/engine/simulation.oracle.test.ts",
  "apps/backend/src/experiments/experiments.integration.test.ts",
  "apps/backend/src/products/products.integration.test.ts",
  "packages/contracts/src/schemas.test.ts",
  "packages/contracts/src/products.test.ts",
], { cwd: root, env, stdio: "inherit", windowsHide: true });
const code = await new Promise((resolve, reject) => {
  vitest.once("error", reject);
  vitest.once("exit", (status, signal) => resolve(status ?? (signal ? 1 : 0)));
});
process.exitCode = code;
