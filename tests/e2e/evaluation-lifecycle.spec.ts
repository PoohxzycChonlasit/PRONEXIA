import { test, expect } from "@playwright/test";

const BASE_URL = "http://127.0.0.1:3000";

test.describe("Evaluation Lifecycle Regression (AC01-AC07)", () => {
  test("AC01: editing input during pending request releases loading and discards obsolete success", async ({ page }) => {
    let releaseResponse!: () => void;
    const responseGate = new Promise<void>((resolve) => {
      releaseResponse = resolve;
    });

    await page.route("**/api/v1/decisions/evaluate", async (route) => {
      await responseGate;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          requestId: "00000000-0000-4000-8000-000000000001",
          modelVersion: "1.0.0",
          schemaVersion: 1,
          inputSnapshot: {
            analysisType: "ANALYSIS",
            context: {
              currency: "THB",
              taxBasis: "EX_VAT",
              horizonDays: 30,
              productLabel: "Stale",
              source: "DEMO",
              quantityEvidence: "ASSUMPTION",
            },
            unitPriceSatang: "200000",
            unitCostSatang: "130000",
            salesQuantity: 100,
            availableStock: { units: 120, compatible: true },
          },
          resultSnapshot: {
            analysisType: "ANALYSIS",
            result: {
              unitPriceSatang: "200000",
              unitCostSatang: "130000",
              salesQuantity: 100,
              revenueSatang: "20000000",
              cogsSatang: "13000000",
              grossProfitSatang: "7000000",
              grossMargin: { numerator: "7", denominator: "20" },
              remainingStock: 20,
              completeness: "COMPLETE",
              unavailable: [],
            },
          },
        }),
      });
    });

    await page.goto(BASE_URL);
    await page.getByRole("button", { name: "ประเมินเป้าหมาย" }).click();
    await page.getByRole("button", { name: "ใส่ข้อมูลสาธิต" }).click();
    await page.getByRole("button", { name: "คำนวณช่วงจำนวน" }).click();

    await expect(page.getByRole("button", { name: "กำลังคำนวณ…" })).toBeDisabled();
    await page.locator("#feasPrice").fill("1900");
    await expect(page.getByRole("button", { name: "คำนวณช่วงจำนวน" })).toBeEnabled();

    releaseResponse();
    await expect(page.getByTestId("feas-status")).toHaveCount(0);
  });

  test("AC02 & AC03: editing during pending HTTP/network failure does not show obsolete error", async ({ page }) => {
    let releaseFailure!: () => void;
    const failureGate = new Promise<void>((resolve) => {
      releaseFailure = resolve;
    });

    await page.route("**/api/v1/decisions/evaluate", async (route) => {
      await failureGate;
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ error: { code: "ERR", message: "Obsolete HTTP error", requestId: "00000000-0000-4000-8000-000000000002" } }),
      });
    });

    await page.goto(BASE_URL);
    await page.getByRole("button", { name: "เปรียบเทียบทางเลือก" }).click();
    await page.getByRole("button", { name: "ใส่ข้อมูลสาธิต" }).click();
    await page.getByRole("button", { name: "เปรียบเทียบผล" }).click();

    await expect(page.getByRole("button", { name: "กำลังเปรียบเทียบ…" })).toBeDisabled();
    await page.locator("#basePrice").fill("2100");
    await expect(page.getByRole("button", { name: "เปรียบเทียบผล" })).toBeEnabled();

    releaseFailure();
    await expect(page.locator("form [role='alert']")).toHaveCount(0);
  });

  test("AC04, AC06 & AC07: real backend evaluation and stale-result clearing on edit", async ({ page }) => {
    await page.goto(BASE_URL);

    // AC06: Financial Analysis against real backend
    await page.getByRole("button", { name: "ใช้ข้อมูลสาธิต: เสื้อยืดผ้าฝ้าย" }).click();
    await page.getByRole("button", { name: "คำนวณผล" }).click();
    await expect(page.getByTestId("result-revenue")).toHaveText("200,000.00 THB");
    await expect(page.getByTestId("result-gross-profit")).toHaveText("70,000.00 THB");
    await expect(page.getByTestId("result-gross-margin")).toHaveText("35% (7/20)");

    // AC04: Edit after success clears obsolete result
    await page.locator("#unitPriceThb").fill("2100");
    await expect(page.getByTestId("result-revenue")).toHaveCount(0);

    // AC07: Target Feasibility [140, 150] against real backend
    await page.getByRole("button", { name: "ประเมินเป้าหมาย" }).click();
    await page.getByRole("button", { name: "ใส่ข้อมูลสาธิต" }).click();
    await page.getByRole("button", { name: "คำนวณช่วงจำนวน" }).click();
    await expect(page.getByTestId("feas-status")).toHaveText("มีช่วงจำนวนที่สอดคล้อง");
    await expect(page.getByTestId("feas-bounds")).toHaveText("140–150 ชิ้น");
    await expect(page.getByText("กำไรขั้นต้นสูงสุด: 75,000.00 THB")).toBeVisible();
    const availableStock = page.getByRole("textbox", { name: "สต็อกที่ใช้ได้ (ชิ้น)" });
    await availableStock.fill("100");
    await page.getByRole("button", { name: "คำนวณช่วงจำนวน" }).click();
    await expect(page.getByTestId("feas-status")).toHaveText("ไม่มีช่วงจำนวนที่สอดคล้อง");
    await expect(page.getByText("กำไรที่ขาดจากเป้า: 20,000.00 THB")).toBeVisible();

    await availableStock.fill("");
    await page.getByRole("button", { name: "คำนวณช่วงจำนวน" }).click();
    await expect(page.getByTestId("feas-status")).toContainText("ข้อมูลยังไม่ครบ");
    await expect(page.getByTestId("feas-bounds")).toContainText("140");

    await page.getByRole("checkbox", { name: "ไม่ใช้สต็อกเป็นเงื่อนไข" }).check();
    await page.getByRole("button", { name: "คำนวณช่วงจำนวน" }).click();
    await expect(page.getByTestId("feas-status")).toHaveText("มีช่วงจำนวนที่สอดคล้อง");
    await expect(page.getByTestId("feas-bounds")).toHaveText("ตั้งแต่ 140 ชิ้นขึ้นไป");
  });

  test("AC05: out-of-order completion (A while B pending, and A after B completed) & mode switching", async ({ page }) => {
    let callCount = 0;
    let releaseA!: () => void;
    const gateA = new Promise<void>((r) => { releaseA = r; });

    await page.route("**/api/v1/decisions/evaluate", async (route) => {
      callCount += 1;
      const current = callCount;
      if (current === 1) {
        await gateA;
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: { code: "ERR", message: "Obsolete A failed", requestId: "00000000-0000-4000-8000-00000000000a" } }),
        });
        return;
      }
      await route.continue();
    });

    await page.goto(BASE_URL);
    await page.getByRole("button", { name: "ใช้ข้อมูลสาธิต: เสื้อยืดผ้าฝ้าย" }).click();
    // Request A (pending)
    await page.getByRole("button", { name: "คำนวณผล" }).click();
    // Edit triggers invalidation, then Request B (completes via real backend)
    await page.locator("#unitPriceThb").fill("2100");
    await page.getByRole("button", { name: "คำนวณผล" }).click();
    await expect(page.getByTestId("result-revenue")).toHaveText("210,000.00 THB");

    // Release obsolete A after B completed: must not overwrite B or show error
    releaseA();
    await expect(page.getByTestId("result-revenue")).toHaveText("210,000.00 THB");
    await expect(page.locator("form [role='alert']")).toHaveCount(0);

    // Mode switching preserves clean state
    await page.getByRole("button", { name: "เปรียบเทียบทางเลือก" }).click();
    await page.getByRole("button", { name: "ใส่ข้อมูลสาธิต" }).click();
    await page.getByRole("button", { name: "เปรียบเทียบผล" }).click();
    const profitRow = page.getByRole("row").filter({ hasText: "กำไรขั้นต้น" });
    await expect(profitRow.locator("td").nth(1)).toHaveText("60,000.00 THB");
    const marginRow = page.getByRole("row").filter({ hasText: "อัตรากำไรขั้นต้น" });
    await expect(marginRow.locator("td").nth(2)).toHaveText("-65/9 pp");
    const cogsRow = page.getByRole("row").filter({ hasText: "ต้นทุนขาย" });
    await expect(cogsRow.locator("td").nth(2)).toContainText("20% (1/5)");
  });
});

test("Thai workspace stays usable at approved widths and supports keyboard evaluation", async ({ page }) => {
  await page.goto(BASE_URL);
  await expect(page.locator("html")).toHaveAttribute("lang", "th");
  const navigation = page.getByRole("navigation", { name: "พื้นที่ทำงานหลัก" });
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(navigation.getByRole("link", { name: /Decision Lab/ })).toHaveAttribute("aria-current", "page");
    await expect(navigation.getByRole("link", { name: /Reports/ })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `workspace width at ${width}px`).toBeLessThanOrEqual(width);
  }

  await page.setViewportSize({ width: 1280, height: 900 });
  const collapseNavigation = page.getByRole("button", { name: "ย่อแถบนำทาง" });
  await collapseNavigation.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "ขยายแถบนำทาง" })).toHaveAttribute("aria-expanded", "false");
  const desktopNavigation = page.locator("#workspace-desktop-navigation");
  const decisionLabLink = desktopNavigation.getByRole("link", { name: "Decision Lab" });
  await expect(decisionLabLink).toBeVisible();
  await decisionLabLink.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`${BASE_URL}/`);
  const expandNavigation = page.getByRole("button", { name: "ขยายแถบนำทาง" });
  await expandNavigation.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "ย่อแถบนำทาง" })).toHaveAttribute("aria-expanded", "true");

  await page.setViewportSize({ width: 390, height: 844 });
  const demo = page.getByRole("button", { name: "ใช้ข้อมูลสาธิต: เสื้อยืดผ้าฝ้าย" });
  await demo.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(demo).toBeFocused();
  expect(await demo.evaluate((button) => parseFloat(getComputedStyle(button).outlineWidth))).toBeGreaterThanOrEqual(2);
  await page.keyboard.press("Enter");
  const evaluate = page.getByRole("button", { name: "คำนวณผล" });
  await evaluate.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("result-gross-profit")).toHaveText("70,000.00 THB");

  const feasibility = page.getByRole("button", { name: "ประเมินเป้าหมาย" });
  await feasibility.focus();
  await page.keyboard.press("Enter");
  const cost = page.getByRole("textbox", { name: "ต้นทุนต่อชิ้น (บาท)" });
  await expect(cost).toBeEnabled();
  const unknownCost = page.getByRole("checkbox", { name: "ไม่ทราบ" });
  await unknownCost.focus();
  await page.keyboard.press("Space");
  await expect(cost).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
