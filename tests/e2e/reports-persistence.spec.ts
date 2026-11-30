import { test, expect } from "@playwright/test";

const BASE_URL = "http://127.0.0.1:3000";
const DECISION_LAB_URL = `${BASE_URL}/decision-lab`;
const cleanupIds: string[] = [];

test.afterEach(async ({ page }) => {
  if (cleanupIds.length === 0) return;
  const ids = cleanupIds.splice(0, cleanupIds.length);
  await page.evaluate(async (recordIds) => {
    for (const id of recordIds) {
      const response = await fetch(`/api/v1/experiments/${encodeURIComponent(id)}`, { method: "DELETE", cache: "no-store" });
      if (response.status !== 204 && response.status !== 404) {
        throw new Error(`Synthetic E2E cleanup failed with HTTP ${response.status}`);
      }
    }
  }, ids);
});

test("Reports save retry is idempotent; history, detail, reuse and confirmed deletion work on mobile", async ({ page }) => {
  const title = `R06 synthetic ${crypto.randomUUID()}`;
  const saveRequestIds: string[] = [];
  let savedRecordId: string | null = null;
  let reevaluatedStock: { units: number; compatible: boolean } | null = null;
  let releaseFirstResponse!: () => void;
  const holdFirstResponse = new Promise<void>((resolve) => { releaseFirstResponse = resolve; });
  let detailRequests = 0;
  let deleteRequests = 0;

  await page.setViewportSize({ width: 390, height: 844 });
  page.on("request", (request) => {
    if (request.method() === "DELETE" && request.url().includes("/api/v1/experiments/")) deleteRequests += 1;
    if (request.method() === "POST" && request.url().includes("/api/v1/decisions/evaluate")) {
      const body = request.postDataJSON() as { input: { availableStock: { units: number; compatible: boolean } | null } };
      reevaluatedStock = body.input.availableStock;
    }
  });
  await page.route("**/api/v1/experiments**", async (route) => {
    if (route.request().method() === "GET" && savedRecordId && route.request().url().includes(savedRecordId)) {
      detailRequests += 1;
      if (detailRequests === 2) {
        return route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: { message: "synthetic report read failure" } }) });
      }
      return route.continue();
    }
    if (route.request().method() !== "POST") return route.continue();
    const intent = route.request().postDataJSON() as { saveRequestId: string };
    saveRequestIds.push(intent.saveRequestId);
    const response = await route.fetch();
    if (saveRequestIds.length === 1) {
      expect(response.status()).toBe(201);
      const created = await response.json() as { id: string };
      savedRecordId = created.id;
      cleanupIds.push(created.id);
      await holdFirstResponse;
      return route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: { code: "TEMPORARY_FAILURE", message: "synthetic uncertain response", requestId: intent.saveRequestId } }),
      });
    }
    expect(response.status()).toBe(200);
    return route.fulfill({ response });
  });

  await page.goto(DECISION_LAB_URL);
  await page.getByRole("button", { name: "ทดลองข้อมูลสังเคราะห์: เสื้อยืดผ้าฝ้าย" }).click();
  await page.locator("#productLabel").fill("");
  await page.locator("#availableStock").fill("80");
  await page.getByRole("checkbox", { name: "สต็อกสอดคล้องกับจำนวนขาย" }).uncheck();
  await page.getByRole("button", { name: "คำนวณผล" }).click();
  await expect(page.getByTestId("result-revenue")).toHaveText("200,000.00 THB");
  await page.locator("#analysis-report-title").fill(title);
  await page.getByRole("button", { name: "บันทึกรายงาน" }).click();
  const currentSave = page.getByRole("button", { name: "บันทึกรายงาน" });
  try {
    await expect(page.getByRole("status")).toContainText("กำลังบันทึกผลชุดที่เลือกไว้");
    await expect(page.locator("#unitPriceThb")).toBeDisabled();
    await expect(page.locator("#analysis-report-title")).toBeDisabled();
    await expect(page.getByRole("button", { name: "เปรียบเทียบทางเลือก" })).toBeDisabled();
    await page.getByRole("navigation", { name: "พื้นที่ทำงานหลัก" }).getByRole("link", { name: "รายงาน", exact: true }).click();
    const reportRow = page.getByRole("row").filter({ hasText: title });
    await expect(reportRow).toBeVisible({ timeout: 20_000 });
    await reportRow.getByRole("link", { name: title }).click();
    await expect(page.getByRole("button", { name: "ใช้ข้อมูลนี้เป็นร่างใหม่" })).toBeDisabled();
    await page.getByRole("navigation", { name: "พื้นที่ทำงานหลัก" }).getByRole("link", { name: "วิเคราะห์", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("กำลังบันทึกผลชุดที่เลือกไว้");
    await expect(page.locator("#unitPriceThb")).toBeDisabled();
  } finally {
    releaseFirstResponse();
  }
  const saveAlert = page.locator("main [role='alert']:visible");
  await expect(saveAlert).toContainText("ไม่ทราบว่าบันทึกสำเร็จหรือไม่");
  await expect(saveAlert).not.toContainText("คำขอจากผลชุดก่อนหน้า");
  await expect(page.locator("#unitPriceThb")).toBeEnabled();
  await page.locator("#unitPriceThb").fill("2100");
  await expect(page.getByTestId("result-revenue")).toHaveCount(0);
  await expect(saveAlert).toContainText("คำขอจากผลชุดก่อนหน้า");
  await expect(currentSave).toBeDisabled();
  await page.getByRole("button", { name: "ส่งคำขอบันทึกเดิมอีกครั้ง" }).click();
  await expect(page.getByRole("status")).toContainText("บันทึกผลการวิเคราะห์แล้ว");
  expect(saveRequestIds).toHaveLength(2);
  expect(saveRequestIds[1]).toBe(saveRequestIds[0]);
  expect(savedRecordId).not.toBeNull();

  await expect(page.getByText("รายงานที่บันทึกเป็นผลชุดก่อนหน้า การแก้ไขปัจจุบันยังไม่ถูกบันทึก")).toBeVisible();
  await expect(currentSave).toBeDisabled();
  await page.getByRole("navigation", { name: "พื้นที่ทำงานหลัก" }).getByRole("link", { name: "รายงาน", exact: true }).click();
  const reportRow = page.getByRole("row").filter({ hasText: title });
  await expect(reportRow).toBeVisible({ timeout: 20_000 });
  await reportRow.getByRole("link", { name: title }).click();
  await expect(page.locator("main:visible [role='alert']")).toContainText("HTTP 503");
  await page.getByRole("button", { name: "ลองโหลดอีกครั้ง" }).click();
  await expect(page.locator("main:visible h1")).toHaveText(title, { timeout: 20_000 });
  expect(detailRequests).toBe(3);
  await expect(page.getByText("80 ชิ้น · สต็อกไม่สอดคล้องกับจำนวนขาย")).toBeVisible();
  await expect(page.locator("dd").filter({ hasText: "200,000.00 THB" })).toHaveCount(1);
  const detailUrl = page.url();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.getByRole("button", { name: "ใช้ข้อมูลนี้เป็นร่างใหม่" }).click();
  const replaceDialog = page.getByRole("dialog", { name: "แทนที่แบบร่างปัจจุบันหรือไม่" });
  await expect(replaceDialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(replaceDialog).toBeHidden();
  await expect(page).toHaveURL(detailUrl);

  await page.getByRole("navigation", { name: "พื้นที่ทำงานหลัก" }).getByRole("link", { name: "วิเคราะห์", exact: true }).click();
  await expect(page.locator("#unitPriceThb")).toHaveValue("2100");
  await page.getByRole("navigation", { name: "พื้นที่ทำงานหลัก" }).getByRole("link", { name: "รายงาน", exact: true }).click();
  await expect(reportRow).toBeVisible();
  await reportRow.getByRole("link", { name: title }).click();
  await expect(page.locator("main:visible h1")).toHaveText(title, { timeout: 20_000 });
  await page.getByRole("button", { name: "ใช้ข้อมูลนี้เป็นร่างใหม่" }).click();
  await expect(replaceDialog).toBeVisible();
  const confirmReplace = replaceDialog.getByRole("button", { name: "แทนที่แบบร่าง" });
  await confirmReplace.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(DECISION_LAB_URL);
  await expect(page.locator("#unitPriceThb")).toHaveValue("2000");
  await expect(page.locator("#productLabel")).toHaveValue("");
  await expect(page.getByTestId("result-revenue")).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  await page.getByRole("button", { name: "คำนวณผล" }).click();
  await expect(page.getByTestId("result-revenue")).toHaveText("200,000.00 THB");
  expect(reevaluatedStock).toEqual({ units: 80, compatible: false });
  await expect(page.getByRole("checkbox", { name: "สต็อกสอดคล้องกับจำนวนขาย" })).not.toBeChecked();

  await page.goto(`${BASE_URL}/reports`);
  await expect(reportRow).toHaveCount(1);
  const deleteButton = reportRow.getByRole("button", { name: `ลบรายงาน ${title}` });

  await deleteButton.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "ลบรายงานนี้หรือไม่" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(reportRow).toHaveCount(1);
  expect(deleteRequests).toBe(0);

  await deleteButton.focus();
  await page.keyboard.press("Enter");
  await expect(dialog).toBeVisible();
  const confirmDelete = dialog.getByRole("button", { name: "ยืนยันลบ" });
  await confirmDelete.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("ลบรายงานที่เลือกแล้ว");
  await expect(page.getByRole("row").filter({ hasText: title })).toHaveCount(0);
  expect(deleteRequests).toBe(1);
  const cleanupIndex = cleanupIds.indexOf(savedRecordId!);
  if (cleanupIndex >= 0) cleanupIds.splice(cleanupIndex, 1);

  await page.goto(detailUrl);
  await expect(page.locator("main [role='alert']:visible")).toContainText("ไม่พบรายงานนี้");
});

test("comparison report reuse preserves incompatible stock and price intent", async ({ page }) => {
  let savedRecordId: string | null = null;
  let reevaluatedScenarioStock: { units: number; compatible: boolean } | null = null;

  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().includes("/api/v1/decisions/evaluate")) {
      const body = request.postDataJSON() as { input: { scenario?: { availableStock: { units: number; compatible: boolean } | null } } };
      reevaluatedScenarioStock = body.input.scenario?.availableStock ?? null;
    }
  });
  await page.goto(DECISION_LAB_URL);
  await page.getByRole("button", { name: "เปรียบเทียบทางเลือก" }).click();
  await page.getByRole("button", { name: "ใส่ข้อมูลสาธิต" }).click();
  await expect(page.getByText("แหล่งข้อมูล: ข้อมูลสาธิตสังเคราะห์")).toBeVisible();
  await page.locator("#scenStock").fill("100");
  await page.getByRole("checkbox", { name: "สต็อกสอดคล้องกับจำนวนขายทางเลือก" }).uncheck();
  await page.getByRole("radio", { name: "กำหนดส่วนลด" }).check();
  await expect(page.getByText("แหล่งข้อมูล: กรอกเอง")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "ส่วนลด (%)" })).toHaveValue("10");
  await page.getByRole("button", { name: "เปรียบเทียบผล" }).click();
  await expect(page.getByRole("table", { name: "ผลการเงินและสต็อกของฐานและทางเลือก" })).toBeVisible();
  const marginDelta = page.getByRole("row").filter({ hasText: "อัตรากำไรขั้นต้น" }).locator("td").nth(2);
  await expect(marginDelta).toContainText("−7.22 จุดเปอร์เซ็นต์");
  await expect(marginDelta).toContainText("−65/9 pp");
  await page.locator("#comparison-report-title").fill(`Comparison reuse ${crypto.randomUUID()}`);
  const saveResponsePromise = page.waitForResponse((response) =>
    response.request().method() === "POST" && new URL(response.url()).pathname === "/api/v1/experiments",
  );
  await page.getByRole("button", { name: "บันทึกรายงาน" }).click();
  const saveResponse = await saveResponsePromise;
  expect([200, 201]).toContain(saveResponse.status());
  const record = await saveResponse.json() as { id: string };
  savedRecordId = record.id;
  cleanupIds.push(record.id);
  await expect(page.getByRole("region", { name: "บันทึกผลการวิเคราะห์" }).getByRole("status")).toContainText("บันทึกผลการวิเคราะห์แล้ว");
  expect(savedRecordId).not.toBeNull();
  await page.getByRole("link", { name: "เปิดรายงาน" }).click();
  await expect(page.locator("main:visible h1")).toContainText("Comparison reuse");
  await expect(page.getByText("100 ชิ้น · สต็อกไม่สอดคล้องกับจำนวนขาย")).toBeVisible();
  await expect(page.getByText("กำหนดส่วนลด · 10%")).toBeVisible();
  await page.getByRole("button", { name: "ใช้ข้อมูลนี้เป็นร่างใหม่" }).click();
  const replaceDialog = page.getByRole("dialog", { name: "แทนที่แบบร่างปัจจุบันหรือไม่" });
  await expect(replaceDialog).toBeVisible();
  await page.getByRole("button", { name: "แทนที่แบบร่าง" }).click();
  await expect(page).toHaveURL(DECISION_LAB_URL);
  await expect(page.getByRole("checkbox", { name: "สต็อกสอดคล้องกับจำนวนขายทางเลือก" })).not.toBeChecked();
  await page.getByRole("button", { name: "เปรียบเทียบผล" }).click();
  await expect(page.getByRole("table", { name: "ผลการเงินและสต็อกของฐานและทางเลือก" })).toBeVisible();
  expect(reevaluatedScenarioStock).toEqual({ units: 100, compatible: false });
});
