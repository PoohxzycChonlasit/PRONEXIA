import { defineConfig } from "@playwright/test";

const executablePath = process.env.PRONEXIA_CHROMIUM_PATH;
if (!executablePath) throw new Error("PRONEXIA_CHROMIUM_PATH must point to an installed browser");

export default defineConfig({
  testDir: "../tests/e2e",
  workers: 1,
  use: {
    launchOptions: { executablePath, headless: true },
  },
});
