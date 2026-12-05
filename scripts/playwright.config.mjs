import { defineConfig } from "@playwright/test";

const executablePath = process.env.PRONEXIA_CHROMIUM_PATH;
if (!executablePath) throw new Error("PRONEXIA_CHROMIUM_PATH must point to an installed browser");
const applicationOrigin = process.env.APP_ORIGIN ?? "http://127.0.0.1:3000";
const browserBaseUrl = process.env.PLAYWRIGHT_BASE_URL ?? applicationOrigin;
const browserUrl = new URL(browserBaseUrl);

export default defineConfig({
  testDir: "../tests/e2e",
  workers: 1,
  use: {
    baseURL: browserUrl.origin,
    launchOptions: { executablePath, headless: true },
  },
});
