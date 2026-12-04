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

test("inverse pricing saves its exact bounds, reuses as a new draft, and supports keyboard and responsive use", async ({ page }) => {
  const title = `F09 synthetic ${crypto.randomUUID()}`;
  let reevaluatedInput: Record<string, unknown> | null = null;

  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().includes("/api/v1/decisions/evaluate")) {
      reevaluatedInput = (request.postDataJSON() as { input: Record<string, unknown> }).input;
    }
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(DECISION_LAB_URL);
  const mode = page.getByRole("button", { name: "หาราคาตามเป้ากำไร" });
  await mode.focus();
  await page.keyboard.press("Enter");
  await expect(mode).toHaveAttribute("aria-pressed", "true");
  const demo = page.getByRole("button", { name: "ใส่ข้อมูลสังเคราะห์" });
  await demo.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#inverse-pricing-cost")).toHaveValue("1300");
  await expect(page.locator("#inverse-pricing-quantity")).toHaveValue("100");
  await expect(page.locator("#inverse-pricing-target")).toHaveValue("70000");

  const calculate = page.getByRole("button", { name: "คำนวณราคาตามเป้ากำไร" });
  await calculate.focus();
  const calculateOutline = await calculate.evaluate((button) => parseFloat(getComputedStyle(button).outlineWidth));
  expect(calculateOutline).toBeGreaterThanOrEqual(2);
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("inverse-pricing-recommended-price")).toHaveText("2,000.00 THB");
  await expect(page.getByTestId("inverse-pricing-gross-profit")).toHaveText("70,000.00 THB");
  await expect(page.getByTestId("inverse-pricing-surplus")).toHaveText("0.00 THB");
  await expect(page.getByTestId("inverse-pricing-shortfall")).toHaveText("0.00 THB");
  expect(reevaluatedInput).toMatchObject({
    analysisType: "INVERSE_PRICING",
    salesQuantity: 100,
    unitCostSatang: "130000",
    minimumGrossProfitSatang: "7000000",
    minimumUnitPriceSatang: null,
    maximumUnitPriceSatang: null,
  });

  const priceBounds = page.getByRole("img", { name: /กรอบราคาธุรกิจ/ });
  for (const width of [320, 390, 768, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(priceBounds).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `F09 page width at ${width}px`).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await priceBounds.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(priceBounds).toBeFocused();
  const chartFocus = await priceBounds.evaluate((element) => parseFloat(getComputedStyle(element).outlineWidth));
  expect(chartFocus).toBeGreaterThanOrEqual(2);

  await page.locator("#inverse-pricing-report-title").fill(title);
  const saveResponsePromise = page.waitForResponse((response) =>
    response.request().method() === "POST" && new URL(response.url()).pathname === "/api/v1/experiments",
  );
  await page.getByRole("button", { name: "บันทึกรายงาน" }).click();
  const saveResponse = await saveResponsePromise;
  expect([200, 201]).toContain(saveResponse.status());
  const savedRecord = await saveResponse.json() as { id: string };
  cleanupIds.push(savedRecord.id);
  await expect(page.getByRole("region", { name: "บันทึกผลการวิเคราะห์" }).getByRole("status")).toContainText("บันทึกผลการวิเคราะห์แล้ว");

  await page.getByRole("navigation", { name: "พื้นที่ทำงานหลัก" }).getByRole("link", { name: "รายงาน", exact: true }).click();
  const row = page.getByRole("row").filter({ hasText: title });
  await expect(row).toBeVisible({ timeout: 20_000 });
  await expect(row).toContainText("หาราคาตามเป้ากำไร");
  await expect(row).toContainText("1.3.0");
  await row.getByRole("link", { name: title }).click();
  await expect(page.locator("main:visible h1")).toHaveText(title);
  await expect(page.getByText("ผลคำนวณราคาตามเป้ากำไร · ภาพบันทึกเดิม")).toBeVisible();
  const savedResult = page.getByRole("region", { name: "ผลที่บันทึกไว้" });
  await expect(savedResult.getByText("ราคาขั้นต่ำที่ระบบรองรับ")).toBeVisible();
  await expect(savedResult.getByText("ช่วงราคาที่ระบบรองรับ")).toBeVisible();
  await expect(savedResult.getByText("กำไรขั้นต้นสูงกว่าเป้า")).toBeVisible();
  await expect(savedResult.getByText("กำไรขั้นต้นที่ยังขาดจากเป้า")).toBeVisible();
  await expect(page.getByRole("complementary", { name: "ข้อมูลและสมมติฐานของรายงาน" }).getByText("จำนวนขายคงที่")).toBeVisible();

  await page.getByRole("button", { name: "ใช้ข้อมูลนี้เป็นร่างใหม่" }).click();
  const replaceDialog = page.getByRole("dialog", { name: "แทนที่แบบร่างปัจจุบันหรือไม่" });
  await expect(replaceDialog).toBeVisible();
  const replaceButton = replaceDialog.getByRole("button", { name: "แทนที่แบบร่าง" });
  await replaceButton.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(DECISION_LAB_URL);
  await expect(page.getByRole("button", { name: "หาราคาตามเป้ากำไร" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#inverse-pricing-cost")).toHaveValue("1300");
  await expect(page.locator("#inverse-pricing-quantity")).toHaveValue("100");
  await expect(page.locator("#inverse-pricing-target")).toHaveValue("70000");
  await expect(page.getByTestId("inverse-pricing-result-content")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "บันทึกรายงาน" })).toBeDisabled();
  await page.getByRole("button", { name: "คำนวณราคาตามเป้ากำไร" }).click();
  await expect(page.getByTestId("inverse-pricing-recommended-price")).toHaveText("2,000.00 THB");
  expect(reevaluatedInput).toMatchObject({
    analysisType: "INVERSE_PRICING",
    salesQuantity: 100,
    unitCostSatang: "130000",
    minimumGrossProfitSatang: "7000000",
  });

  await page.getByRole("navigation", { name: "พื้นที่ทำงานหลัก" }).getByRole("link", { name: "รายงาน", exact: true }).click();
  await expect(row).toBeVisible({ timeout: 20_000 });
  const deleteButton = row.getByRole("button", { name: `ลบรายงาน ${title}` });
  await deleteButton.focus();
  await page.keyboard.press("Enter");
  const deleteDialog = page.getByRole("dialog", { name: "ลบรายงานนี้หรือไม่" });
  await expect(deleteDialog).toBeVisible();
  const confirmDelete = deleteDialog.getByRole("button", { name: "ยืนยันลบ" });
  await confirmDelete.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("ลบรายงานที่เลือกแล้ว");
  await expect(row).toHaveCount(0);
  const cleanupIndex = cleanupIds.indexOf(savedRecord.id);
  if (cleanupIndex >= 0) cleanupIds.splice(cleanupIndex, 1);
});

test("F09 zero-quantity finite interval wording survives in the saved report detail", async ({ page }) => {
  const title = `F09 zero quantity ${crypto.randomUUID()}`;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(DECISION_LAB_URL);
  await page.getByRole("button", { name: "หาราคาตามเป้ากำไร" }).click();
  await page.getByRole("button", { name: "ใส่ข้อมูลสังเคราะห์" }).click();
  await page.locator("#inverse-pricing-quantity").fill("0");
  await page.locator("#inverse-pricing-target").fill("0");
  await page.getByRole("button", { name: "คำนวณราคาตามเป้ากำไร" }).click();
  await expect(page.getByTestId("inverse-pricing-recommended-price")).toHaveText("ไม่ต้องเลือกราคาเมื่อจำนวนขายเป็นศูนย์");

  await page.locator("#inverse-pricing-report-title").fill(title);
  const saveResponsePromise = page.waitForResponse((response) =>
    response.request().method() === "POST" && new URL(response.url()).pathname === "/api/v1/experiments",
  );
  await page.getByRole("button", { name: "บันทึกรายงาน" }).click();
  const saveResponse = await saveResponsePromise;
  expect([200, 201]).toContain(saveResponse.status());
  const savedRecord = await saveResponse.json() as { id: string };
  cleanupIds.push(savedRecord.id);

  await page.getByRole("navigation", { name: "พื้นที่ทำงานหลัก" }).getByRole("link", { name: "รายงาน", exact: true }).click();
  const row = page.getByRole("row").filter({ hasText: title });
  await expect(row).toBeVisible({ timeout: 20_000 });
  await row.getByRole("link", { name: title }).click();
  const savedResult = page.getByRole("region", { name: "ผลที่บันทึกไว้" });
  await expect(savedResult.getByText("ไม่ต้องเลือกราคาเมื่อจำนวนขายเป็นศูนย์", { exact: true })).toBeVisible();

  await page.getByRole("navigation", { name: "พื้นที่ทำงานหลัก" }).getByRole("link", { name: "รายงาน", exact: true }).click();
  const deleteButton = row.getByRole("button", { name: `ลบรายงาน ${title}` });
  await deleteButton.click();
  const deleteDialog = page.getByRole("dialog", { name: "ลบรายงานนี้หรือไม่" });
  await expect(deleteDialog).toBeVisible();
  await deleteDialog.getByRole("button", { name: "ยืนยันลบ" }).click();
  await expect(page.getByRole("status")).toContainText("ลบรายงานที่เลือกแล้ว");
  await expect(row).toHaveCount(0);
  const cleanupIndex = cleanupIds.indexOf(savedRecord.id);
  if (cleanupIndex >= 0) cleanupIds.splice(cleanupIndex, 1);
});

test("F10 sensitivity evaluates, saves, reuses with hydrated inputs, cancels delete, and confirms deletion", async ({ page }) => {
  const title = `F10 synthetic ${crypto.randomUUID()}`;
  await page.goto(DECISION_LAB_URL);
  const mode = page.getByRole("button", { name: "วิเคราะห์ความอ่อนไหว" });
  await mode.click();
  await expect(mode).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "ใส่ข้อมูลสังเคราะห์ F10" }).click();
  await expect(page.locator("#sensitivity-price")).toHaveValue("2000");
  await expect(page.locator("#sensitivity-cost")).toHaveValue("1300");
  await expect(page.locator("#sensitivity-quantity")).toHaveValue("100");
  await expect(page.locator("#sensitivity-sweep")).toHaveValue("1500, 2000, 2500");
  await expect(page.locator("#sensitivity-target")).toHaveValue("70000");

  await page.getByRole("button", { name: "คำนวณความอ่อนไหว" }).click();
  await expect(page.getByTestId("sensitivity-baseline-gp")).toHaveText("70,000.00 THB");
  await expect(page.getByTestId("sensitivity-chart")).toBeVisible();

  await page.locator("#sensitivity-report-title").fill(title);
  const saveRespPromise = page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/v1/experiments");
  await page.getByRole("button", { name: "บันทึกรายงาน" }).click();
  const saveResp = await saveRespPromise;
  expect([200, 201]).toContain(saveResp.status());
  const saved = await saveResp.json() as { id: string };
  cleanupIds.push(saved.id);

  await page.getByRole("navigation", { name: "พื้นที่ทำงานหลัก" }).getByRole("link", { name: "รายงาน", exact: true }).click();
  const row = page.getByRole("row").filter({ hasText: title });
  await expect(row).toBeVisible({ timeout: 20_000 });
  await expect(row).toContainText("วิเคราะห์ความอ่อนไหว");
  await expect(row).toContainText("1.3.0");
  await row.getByRole("link", { name: title }).click();
  await expect(page.locator("main:visible h1")).toHaveText(title);
  await expect(page.getByText("ผลวิเคราะห์ความอ่อนไหว · ภาพบันทึกเดิม")).toBeVisible();

  await page.getByRole("button", { name: "ใช้ข้อมูลนี้เป็นร่างใหม่" }).click();
  const replaceDialog = page.getByRole("dialog", { name: "แทนที่แบบร่างปัจจุบันหรือไม่" });
  await expect(replaceDialog).toBeVisible();
  await replaceDialog.getByRole("button", { name: "แทนที่แบบร่าง" }).click();
  await expect(page).toHaveURL(DECISION_LAB_URL);
  await expect(page.getByRole("button", { name: "วิเคราะห์ความอ่อนไหว" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#sensitivity-price")).toHaveValue("2000");
  await expect(page.locator("#sensitivity-sweep")).toHaveValue("1500, 2000, 2500");
  await expect(page.getByTestId("sensitivity-result-content")).toHaveCount(0);

  await page.getByRole("navigation", { name: "พื้นที่ทำงานหลัก" }).getByRole("link", { name: "รายงาน", exact: true }).click();
  await expect(row).toBeVisible({ timeout: 20_000 });
  await row.getByRole("button", { name: `ลบรายงาน ${title}` }).click();
  const deleteDialog = page.getByRole("dialog", { name: "ลบรายงานนี้หรือไม่" });
  await expect(deleteDialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(deleteDialog).toBeHidden();
  await expect(row).toBeVisible();

  await row.getByRole("button", { name: `ลบรายงาน ${title}` }).click();
  await expect(deleteDialog).toBeVisible();
  await deleteDialog.getByRole("button", { name: "ยืนยันลบ" }).click();
  await expect(row).toHaveCount(0);
  const cleanupIndex = cleanupIds.indexOf(saved.id);
  if (cleanupIndex >= 0) cleanupIds.splice(cleanupIndex, 1);
});

test("AC07: 21-point F10 boundary payloads pass Next.js gateway -> NestJS -> PostgreSQL for all three axes", async ({ page, request }) => {
  await page.goto(DECISION_LAB_URL);
  const thai120 = "ทดสอบขอบเขตภาษาไทย".repeat(6).slice(0, 120);
  const headers = { "content-type": "application/json", origin: "http://127.0.0.1:3000" };
  const axes = [
    {
      name: "UNIT_PRICE",
      input: {
        analysisType: "SENSITIVITY" as const,
        context: { currency: "THB" as const, taxBasis: "EX_VAT" as const, horizonDays: 366, productLabel: thai120, source: "MANUAL" as const, quantityEvidence: "ASSUMPTION" as const },
        baseline: { unitPriceSatang: "1000000000000", unitCostSatang: "1", salesQuantity: 1_000_000_000, availableStock: { units: 1_000_000_000, compatible: true } },
        sweep: { axis: "UNIT_PRICE" as const, valuesSatang: [...Array.from({ length: 20 }, (_, i) => String(i + 1)), "1000000000000"] },
        minimumGrossProfitSatang: "999999999999999999",
      },
    },
    {
      name: "UNIT_COST",
      input: {
        analysisType: "SENSITIVITY" as const,
        context: { currency: "THB" as const, taxBasis: "EX_VAT" as const, horizonDays: 366, productLabel: thai120, source: "MANUAL" as const, quantityEvidence: "ASSUMPTION" as const },
        baseline: { unitPriceSatang: "1", unitCostSatang: "1000000000000", salesQuantity: 1_000_000_000, availableStock: { units: 1_000_000_000, compatible: true } },
        sweep: { axis: "UNIT_COST" as const, valuesSatang: [...Array.from({ length: 20 }, (_, i) => String(i + 1)), "1000000000000"] },
        minimumGrossProfitSatang: "-999999999999999999",
      },
    },
    {
      name: "SALES_QUANTITY",
      input: {
        analysisType: "SENSITIVITY" as const,
        context: { currency: "THB" as const, taxBasis: "EX_VAT" as const, horizonDays: 366, productLabel: thai120, source: "MANUAL" as const, quantityEvidence: "ASSUMPTION" as const },
        baseline: { unitPriceSatang: "1000000000000", unitCostSatang: "500000000000", salesQuantity: 1_000_000_000, availableStock: { units: 1_000_000_000, compatible: true } },
        sweep: { axis: "SALES_QUANTITY" as const, values: [...Array.from({ length: 20 }, (_, i) => i), 1_000_000_000] },
        minimumGrossProfitSatang: "0",
      },
    },
  ];

  for (const axisCase of axes) {
    const evalBody = JSON.stringify({ requestId: crypto.randomUUID(), input: axisCase.input });
    expect(Buffer.byteLength(evalBody, "utf8")).toBeLessThan(128 * 1024);
    const evalRes = await request.post("http://127.0.0.1:3000/api/v1/decisions/evaluate", { headers, data: evalBody });
    expect(evalRes.status()).toBe(200);
    const evalText = await evalRes.text();
    expect(Buffer.byteLength(evalText, "utf8")).toBeLessThan(256 * 1024);
    const evaluation = JSON.parse(evalText);
    expect(evaluation.resultSnapshot.points).toHaveLength(21);

    const saveBody = JSON.stringify({ saveRequestId: crypto.randomUUID(), title: thai120, evaluation });
    expect(Buffer.byteLength(saveBody, "utf8")).toBeLessThan(128 * 1024);
    const saveRes = await request.post("http://127.0.0.1:3000/api/v1/experiments", { headers, data: saveBody });
    expect(saveRes.status()).toBe(201);
    const saveText = await saveRes.text();
    expect(Buffer.byteLength(saveText, "utf8")).toBeLessThan(256 * 1024);
    const saved = JSON.parse(saveText) as { id: string };
    cleanupIds.push(saved.id);

    const historyRes = await request.get("http://127.0.0.1:3000/api/v1/experiments?limit=5", { headers: { origin: "http://127.0.0.1:3000" } });
    expect(historyRes.status()).toBe(200);
    expect((await historyRes.json()).items.some((item: { id: string }) => item.id === saved.id)).toBe(true);

    const detailRes = await request.get(`http://127.0.0.1:3000/api/v1/experiments/${saved.id}`, { headers: { origin: "http://127.0.0.1:3000" } });
    expect(detailRes.status()).toBe(200);
    const detailText = await detailRes.text();
    expect(Buffer.byteLength(detailText, "utf8")).toBeLessThan(256 * 1024);
  }
});

test("PRX-03: feasibility evaluates, saves, opens detail, reuses as fresh draft, cancels delete, and confirms deletion", async ({ page }) => {
  const title = `Feasibility synthetic ${crypto.randomUUID()}`;
  await page.goto(DECISION_LAB_URL);
  const mode = page.getByRole("button", { name: "ประเมินเป้าหมาย" });
  await mode.click();
  await expect(mode).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "ใส่ข้อมูลสาธิต" }).click();
  await expect(page.locator("#feasPrice")).toHaveValue("1800");
  await expect(page.locator("#feasCost")).toHaveValue("1300");
  await expect(page.locator("#feasStock")).toHaveValue("150");
  await expect(page.locator("#feasProfit")).toHaveValue("70000");

  await page.getByRole("button", { name: "คำนวณช่วงจำนวน" }).click();
  await expect(page.getByTestId("feas-status")).toHaveText("มีช่วงจำนวนที่สอดคล้อง");
  await expect(page.getByTestId("feas-bounds")).toHaveText("140–150 ชิ้น");

  await page.locator("#feasibility-report-title").fill(title);
  const saveRespPromise = page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/v1/experiments");
  await page.getByRole("button", { name: "บันทึกรายงาน" }).click();
  const saveResp = await saveRespPromise;
  expect([200, 201]).toContain(saveResp.status());
  const saved = await saveResp.json() as { id: string };
  cleanupIds.push(saved.id);
  await expect(page.getByRole("region", { name: "บันทึกผลการวิเคราะห์" }).getByRole("status")).toContainText("บันทึกผลการวิเคราะห์แล้ว");

  await page.getByRole("navigation", { name: "พื้นที่ทำงานหลัก" }).getByRole("link", { name: "รายงาน", exact: true }).click();
  const row = page.getByRole("row").filter({ hasText: title });
  await expect(row).toBeVisible({ timeout: 20_000 });
  await expect(row).toContainText("ประเมินเป้าหมาย");
  await row.getByRole("link", { name: title }).click();
  await expect(page.locator("main:visible h1")).toHaveText(title);
  await expect(page.getByRole("region", { name: "ผลที่บันทึกไว้" })).toContainText("140–150 ชิ้น");
  await expect(page.getByRole("region", { name: "ผลที่บันทึกไว้" })).toContainText("มีช่วงจำนวนที่สอดคล้อง");

  await page.getByRole("button", { name: "ใช้ข้อมูลนี้เป็นร่างใหม่" }).click();
  const replaceDialog = page.getByRole("dialog", { name: "แทนที่แบบร่างปัจจุบันหรือไม่" });
  await expect(replaceDialog).toBeVisible();
  await replaceDialog.getByRole("button", { name: "แทนที่แบบร่าง" }).click();
  await expect(page).toHaveURL(DECISION_LAB_URL);
  await expect(page.getByRole("button", { name: "ประเมินเป้าหมาย" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#feasPrice")).toHaveValue("1800");
  await expect(page.locator("#feasCost")).toHaveValue("1300");
  await expect(page.locator("#feasStock")).toHaveValue("150");
  await expect(page.locator("#feasProfit")).toHaveValue("70000");
  await expect(page.getByTestId("feas-bounds")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "บันทึกรายงาน" })).toBeDisabled();

  await page.getByRole("button", { name: "คำนวณช่วงจำนวน" }).click();
  await expect(page.getByTestId("feas-bounds")).toHaveText("140–150 ชิ้น");

  await page.getByRole("navigation", { name: "พื้นที่ทำงานหลัก" }).getByRole("link", { name: "รายงาน", exact: true }).click();
  await expect(row).toBeVisible({ timeout: 20_000 });
  await row.getByRole("button", { name: `ลบรายงาน ${title}` }).click();
  const deleteDialog = page.getByRole("dialog", { name: "ลบรายงานนี้หรือไม่" });
  await expect(deleteDialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(deleteDialog).toBeHidden();
  await expect(row).toBeVisible();

  await row.getByRole("button", { name: `ลบรายงาน ${title}` }).click();
  await expect(deleteDialog).toBeVisible();
  await deleteDialog.getByRole("button", { name: "ยืนยันลบ" }).click();
  await expect(row).toHaveCount(0);
  const cleanupIndex = cleanupIds.indexOf(saved.id);
  if (cleanupIndex >= 0) cleanupIds.splice(cleanupIndex, 1);
});
