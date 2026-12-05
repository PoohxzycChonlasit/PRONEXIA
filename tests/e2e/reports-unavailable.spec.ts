import { test, expect } from "@playwright/test";
import { continueWithApprovedOrigin, installApprovedOriginForwarding } from "./approved-origin";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? process.env.APP_ORIGIN ?? "http://127.0.0.1:3000";
const DECISION_LAB_URL = `${BASE_URL}/decision-lab`;
test.beforeEach(async ({ page }) => installApprovedOriginForwarding(page));

test("Reports fail closed without database; evaluation stays available and save retries keep the same intent", async ({ page }) => {
  const saveRequestIds: string[] = [];
  let historyRequests = 0;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/api/v1/experiments**", async (route) => {
    if (route.request().method() === "POST") {
      const body = route.request().postDataJSON() as { saveRequestId: string };
      saveRequestIds.push(body.saveRequestId);
    } else if (route.request().method() === "GET") historyRequests += 1;
    return continueWithApprovedOrigin(route);
  });

  await page.goto(DECISION_LAB_URL);
  await page.getByRole("button", { name: "ทดลองข้อมูลสังเคราะห์: เสื้อยืดผ้าฝ้าย" }).click();
  await page.getByRole("button", { name: "คำนวณผล" }).click();
  await expect(page.getByTestId("result-revenue")).toHaveText("200,000.00 THB");
  await page.locator("#analysis-report-title").fill(`R06 unavailable ${crypto.randomUUID()}`);
  await page.getByRole("button", { name: "บันทึกรายงาน" }).click();
  await expect(page.locator("main [role='alert']:visible")).toContainText("ไม่ทราบว่าบันทึกสำเร็จหรือไม่");
  await page.getByRole("button", { name: "ส่งคำขอบันทึกเดิมอีกครั้ง" }).click();
  await expect(page.locator("main [role='alert']:visible")).toContainText("ไม่ทราบว่าบันทึกสำเร็จหรือไม่");
  expect(saveRequestIds).toHaveLength(2);
  expect(saveRequestIds[1]).toBe(saveRequestIds[0]);

  await page.goto(`${BASE_URL}/reports`);
  await expect(page.locator("main [role='alert']:visible")).toContainText("HTTP 503");
  await page.getByRole("button", { name: "ลองอีกครั้ง" }).click();
  await expect(page.locator("main [role='alert']:visible")).toContainText("HTTP 503");
  expect(historyRequests).toBeGreaterThanOrEqual(2);

  await page.goto(`${BASE_URL}/reports/00000000-0000-4000-8000-000000000099`);
  await expect(page.locator("main [role='alert']:visible")).toContainText("HTTP 503");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
