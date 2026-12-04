import { test, expect } from "@playwright/test";

const BASE_URL = "http://127.0.0.1:3000";
const HOME_URL = BASE_URL;
const DECISION_LAB_URL = `${BASE_URL}/decision-lab`;

test("Home remains database-independent and opens the Decision Lab route", async ({ page }) => {
  const blockedRequests: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.origin !== BASE_URL || url.pathname.startsWith("/api/")) blockedRequests.push(url.href);
  });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== BASE_URL || url.pathname.startsWith("/api/")) return route.abort();
    return route.continue();
  });

  await page.goto(HOME_URL);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText(/ตัวอย่างสินค้าแฟชั่นสังเคราะห์/)).toBeVisible();
  expect(blockedRequests).toEqual([]);
  const analysisLink = page.getByRole("navigation").getByRole("link", { name: "วิเคราะห์", exact: true }).first();
  await expect(analysisLink).toHaveAttribute("href", "/decision-lab");

  await analysisLink.click();
  await expect(page).toHaveURL(DECISION_LAB_URL);
  await expect(page.locator("#unitPriceThb")).toBeVisible();
});

test("Home tells the synthetic price story and switches emphasis without API access", async ({ page }) => {
  let apiRequests = 0;
  page.on("request", (request) => {
    if (request.url().includes("/api/")) apiRequests += 1;
  });

  await page.goto(HOME_URL);
  const revenueStory = page.getByTestId("h04-story-revenue-profit");
  await expect(revenueStory.getByRole("heading", { name: "รายได้เพิ่ม แต่กำไรขั้นต้นลด" })).toBeVisible();
  await expect(revenueStory.locator("strong").nth(0)).toHaveText("+8%");
  await expect(revenueStory.getByTestId("h04-revenue-exact-relative")).toBeHidden();
  await expect(page.locator("#proof")).toContainText("−14.29%");

  const intel = page.locator("#intelligence");
  await intel.scrollIntoViewIfNeeded();
  await intel.locator('[data-h02-dot="promotion"]').click();
  await expect(intel.locator("[data-h02-carousel]")).toHaveAttribute("data-h02-active", "promotion");
  await expect(intel).toContainText("฿216,000");
  await expect(intel).toContainText("−฿10,000");
  await intel.locator('[data-h02-dot="baseline"]').click();
  await expect(intel.locator("[data-h02-carousel]")).toHaveAttribute("data-h02-active", "baseline");
  await expect(intel).toContainText("฿200,000");
  expect(apiRequests).toBe(0);
});

test("Home chart texture respects reduced motion and remains decorative", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(HOME_URL);
  await expect(page.locator("#intelligence [data-h02-carousel]")).toHaveAttribute("data-h02-active", "baseline");
  await expect(page.locator("#intelligence")).toContainText("฿200,000");
  expect(
    await page.locator("#home-hero-stage").evaluate((stage) => stage.parentElement?.getAttribute("data-reduced-motion")),
  ).toBe("true");
  await expect(page.locator("#home-hero-stage")).toHaveAttribute("data-ambient-running", "false");
  await expect(page.locator("#home-hero-stage [data-hero-placeholder]")).toHaveAttribute("aria-hidden", "true");
});

test("analysis fields remain touch-sized and retain the draft across viewport changes", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(DECISION_LAB_URL);
  const price = page.locator("#unitPriceThb");
  await price.fill("2111.25");
  for (const width of [320, 390, 768, 1024, 1440, 1920, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(price).toHaveValue("2111.25");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width < 768) {
      for (const id of ["productLabel", "unitPriceThb", "unitCostThb", "salesQuantity", "availableStock"]) {
        const box = await page.locator(`#${id}`).boundingBox();
        expect(box?.height).toBeGreaterThanOrEqual(44);
      }
    }
  }
});

test("Decision Lab keeps its evaluated draft when visiting Home and returning", async ({ page }) => {
  await page.goto(DECISION_LAB_URL);
  await page.getByRole("button", { name: "ทดลองข้อมูลสังเคราะห์: เสื้อยืดผ้าฝ้าย" }).click();
  await page.locator("#unitPriceThb").fill("2111");
  await page.getByRole("button", { name: "คำนวณผล" }).click();
  await expect(page.getByTestId("result-revenue")).toHaveText("211,100.00 THB");

  await page.getByRole("navigation", { name: "พื้นที่ทำงานหลัก" }).getByRole("link", { name: "หน้าแรก" }).click();
  await expect(page).toHaveURL(HOME_URL);
  await page.getByRole("navigation", { name: "เมนูหลัก" }).getByRole("link", { name: "วิเคราะห์" }).click();
  await expect(page).toHaveURL(DECISION_LAB_URL);
  await expect(page.locator("#unitPriceThb")).toHaveValue("2111");
  await expect(page.getByTestId("result-revenue")).toHaveText("211,100.00 THB");
});

test("Home keeps the financial proof responsive and keyboard-scrollable", async ({ page }) => {
  const proof = page.locator("#proof");
  const proofTable = proof.locator("table");
  const tableRegion = proof.getByRole("region", { name: "ตารางสมมติฐานและผลลัพธ์ทางการเงิน เลื่อนแนวนอนได้" });

  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(HOME_URL);
    await proof.locator("summary").first().click();
    await expect(proofTable).toBeVisible();
    await expect(tableRegion).toBeVisible();
    if (width === 320) {
      const dimensions = await tableRegion.evaluate((region) => ({ scrollWidth: region.scrollWidth, clientWidth: region.clientWidth }));
      expect(dimensions.scrollWidth).toBeGreaterThan(dimensions.clientWidth);
      await tableRegion.focus();
      await page.keyboard.press("ArrowRight");
      await expect.poll(() => tableRegion.evaluate((region) => region.scrollLeft)).toBeGreaterThan(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `Home width at ${width}px`).toBeLessThanOrEqual(width + 1);
  }
});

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

    await page.goto(DECISION_LAB_URL);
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

    await page.goto(DECISION_LAB_URL);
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
    await page.goto(DECISION_LAB_URL);

    // AC06: Financial Analysis against real backend
    await page.getByRole("button", { name: "ทดลองข้อมูลสังเคราะห์: เสื้อยืดผ้าฝ้าย" }).click();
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
    const maximumGrossProfit = page.locator("dl").filter({ hasText: "กำไรขั้นต้นสูงสุด" }).locator("dd").first();
    await expect(maximumGrossProfit).toHaveText("75,000.00 THB");
    const availableStock = page.getByRole("textbox", { name: "สต็อกที่ใช้ได้ (ชิ้น)" });
    const originalViewport = page.viewportSize();
    await page.setViewportSize({ width: 320, height: 900 });
    for (const maximum of ["141", "140"]) {
      await availableStock.fill(maximum);
      await page.getByRole("button", { name: "คำนวณช่วงจำนวน" }).click();
      const chart = page.getByTestId("feasibility-range-finite");
      const lower = chart.getByText("ขั้นต่ำ: 140 ชิ้น", { exact: true });
      const upper = chart.getByText(`ขั้นสูง: ${maximum} ชิ้น`, { exact: true });
      await expect(lower).toBeVisible();
      await expect(upper).toBeVisible();
      const a = await lower.boundingBox();
      const b = await upper.boundingBox();
      expect(a && b && (a.y + a.height <= b.y || b.y + b.height <= a.y || a.x + a.width <= b.x || b.x + b.width <= a.x)).toBeTruthy();
    }
    if (originalViewport) await page.setViewportSize(originalViewport);
    await availableStock.fill("100");
    await page.getByRole("button", { name: "คำนวณช่วงจำนวน" }).click();
    await expect(page.getByTestId("feas-status")).toHaveText("ไม่มีช่วงจำนวนที่สอดคล้อง");
    const profitShortfall = page.locator("dl").filter({ hasText: "กำไรที่ขาดจากเป้า" }).locator("dd").nth(1);
    await expect(profitShortfall).toHaveText("20,000.00 THB");

    await availableStock.fill("");
    await page.getByRole("button", { name: "คำนวณช่วงจำนวน" }).click();
    await expect(page.getByTestId("feas-status")).toContainText("ข้อมูลยังไม่ครบ");
    await expect(page.getByTestId("feas-bounds")).toContainText("140");

    await page.getByRole("checkbox", { name: "ไม่ใช้สต็อกเป็นเงื่อนไข" }).check();
    await page.getByRole("button", { name: "คำนวณช่วงจำนวน" }).click();
    await expect(page.getByTestId("feas-status")).toHaveText("มีช่วงจำนวนที่สอดคล้อง");
    await expect(page.getByTestId("feas-bounds")).toHaveText("ตั้งแต่ 140 ชิ้นขึ้นไป");
    await expect(page.getByTestId("feasibility-range-unbounded")).toContainText("ไม่มีขอบเขตบน");
    await expect(page.getByTestId("feasibility-range-unbounded")).not.toContainText("ไม่เกิน 0 ชิ้น");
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

    await page.goto(DECISION_LAB_URL);
    await page.getByRole("button", { name: "ทดลองข้อมูลสังเคราะห์: เสื้อยืดผ้าฝ้าย" }).click();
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
    await expect(marginRow.locator("td").nth(2)).toContainText("−7.22 จุดเปอร์เซ็นต์");
    await expect(marginRow.locator("td").nth(2)).toContainText("−65/9 pp");
    const cogsRow = page.getByRole("row").filter({ hasText: "ต้นทุนขาย" });
    await expect(cogsRow.locator("td").nth(2)).toContainText("20% (1/5)");
  });
});

test("Thai workspace stays usable at approved widths and supports keyboard evaluation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(DECISION_LAB_URL);
  await expect(page.locator("html")).toHaveAttribute("lang", "th");
  const demoButton = page.getByRole("button", { name: "ทดลองข้อมูลสังเคราะห์: เสื้อยืดผ้าฝ้าย" });
  const reducedMotionDuration = await demoButton.evaluate((button) => getComputedStyle(button).transitionDuration);
  expect(parseFloat(reducedMotionDuration)).toBeLessThanOrEqual(0.001);

  const inputBoundaryContrast = await page.locator("#unitPriceThb").evaluate((input) => {
    const luminance = (color: string) => {
      const channels = color.match(/[\d.]+/g)?.slice(0, 3).map(Number);
      if (!channels || channels.length !== 3) throw new Error(`Unexpected computed color: ${color}`);
      const linear = channels.map((channel) => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
    };
    const ratio = (first: string, second: string) => {
      const a = luminance(first);
      const b = luminance(second);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    };
    const border = getComputedStyle(input).borderTopColor;
    const inputFill = getComputedStyle(input).backgroundColor;
    const formSurface = getComputedStyle(input.closest("form")!).backgroundColor;
    return { borderToFill: ratio(border, inputFill), borderToSurface: ratio(border, formSurface) };
  });
  expect(inputBoundaryContrast.borderToFill).toBeGreaterThanOrEqual(3);
  expect(inputBoundaryContrast.borderToSurface).toBeGreaterThanOrEqual(3);

  const navigation = page.getByRole("navigation", { name: "พื้นที่ทำงานหลัก" });
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(navigation.getByRole("link", { name: "วิเคราะห์", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(navigation.getByRole("link", { name: "รายงาน", exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `workspace width at ${width}px`).toBeLessThanOrEqual(width);
  }

  await page.setViewportSize({ width: 1280, height: 900 });
  const collapseNavigation = page.getByRole("button", { name: "ย่อเมนูหลัก" });
  await collapseNavigation.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "ขยายเมนูหลัก" })).toHaveAttribute("aria-expanded", "false");
  const desktopNavigation = page.locator("#workspace-desktop-navigation");
  const decisionLabLink = desktopNavigation.getByRole("link", { name: "วิเคราะห์", exact: true });
  await expect(decisionLabLink).toBeVisible();
  await decisionLabLink.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(DECISION_LAB_URL);
  const expandNavigation = page.getByRole("button", { name: "ขยายเมนูหลัก" });
  await expandNavigation.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "ย่อเมนูหลัก" })).toHaveAttribute("aria-expanded", "true");

  await page.setViewportSize({ width: 390, height: 844 });
  const demo = demoButton;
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
  const cost = page.getByRole("textbox", { name: "ต้นทุน (บาท)" });
  await expect(cost).toBeEnabled();
  const unknownCost = page.getByRole("checkbox", { name: "ไม่ทราบ" });
  await unknownCost.focus();
  await page.keyboard.press("Space");
  await expect(cost).toBeDisabled();

  const comparison = page.getByRole("button", { name: "เปรียบเทียบทางเลือก" });
  await comparison.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "ใส่ข้อมูลสาธิต" }).click();
  await page.getByRole("button", { name: "เปรียบเทียบผล" }).click();
  const comparisonResult = page.getByRole("region", { name: "ผลการเปรียบเทียบ" });
  await expect(comparisonResult).toBeVisible();
  await expect(comparisonResult.locator('[aria-label="สรุปผลเปรียบเทียบสำหรับหน้าจอแคบ"]')).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "คำนวณผลการเปรียบเทียบแล้ว" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("inverse pricing reference result is exact and edits clear current save eligibility", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(DECISION_LAB_URL);
  await page.getByRole("button", { name: "หาราคาตามเป้ากำไร" }).click();
  await page.getByRole("button", { name: "ใส่ข้อมูลสังเคราะห์" }).click();
  await expect(page.locator("#inverse-pricing-cost")).toHaveValue("1300");
  await expect(page.locator("#inverse-pricing-quantity")).toHaveValue("100");
  await expect(page.locator("#inverse-pricing-target")).toHaveValue("70000");

  await page.getByRole("button", { name: "คำนวณราคาตามเป้ากำไร" }).click();
  await expect(page.getByTestId("inverse-pricing-recommended-price")).toHaveText("2,000.00 THB");
  await expect(page.getByTestId("inverse-pricing-gross-profit")).toHaveText("70,000.00 THB");
  await expect(page.getByTestId("inverse-pricing-surplus")).toHaveText("0.00 THB");
  await expect(page.getByTestId("inverse-pricing-shortfall")).toHaveText("0.00 THB");
  await expect(page.getByRole("img", { name: /กรอบราคาธุรกิจ/ })).toBeVisible();

  const cost = page.getByRole("textbox", { name: "ต้นทุนต่อชิ้น (บาท)" });
  const unknownCost = page.getByRole("checkbox", { name: "ยังไม่ทราบต้นทุน" });
  await unknownCost.check();
  await expect(cost).toBeDisabled();
  await expect(page.getByTestId("inverse-pricing-result-content")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "บันทึกรายงาน" })).toBeDisabled();

  await page.getByRole("button", { name: "คำนวณราคาตามเป้ากำไร" }).click();
  await expect(page.getByTestId("inverse-pricing-status")).toContainText("ไม่ทราบต้นทุนต่อชิ้น");
  await expect(page.getByRole("button", { name: "บันทึกรายงาน" })).toBeEnabled();

  await unknownCost.uncheck();
  await expect(cost).toBeEnabled();
  await expect(page.getByTestId("inverse-pricing-result-content")).toHaveCount(0);
  await page.getByRole("button", { name: "คำนวณราคาตามเป้ากำไร" }).click();
  await expect(page.getByTestId("inverse-pricing-recommended-price")).toHaveText("2,000.00 THB");

  await page.locator("#inverse-pricing-ceiling").fill("1900");
  await page.getByRole("button", { name: "คำนวณราคาตามเป้ากำไร" }).click();
  await expect(page.getByTestId("inverse-pricing-status")).toContainText("สูงกว่าราคาสูงสุดของธุรกิจ");
  await expect(page.getByRole("button", { name: "บันทึกรายงาน" })).toBeEnabled();

  await page.locator("#inverse-pricing-ceiling").fill("");
  await page.getByRole("button", { name: "คำนวณราคาตามเป้ากำไร" }).click();
  await expect(page.getByTestId("inverse-pricing-recommended-price")).toHaveText("2,000.00 THB");

  await page.locator("#inverse-pricing-target").fill("");
  await page.getByRole("button", { name: "คำนวณราคาตามเป้ากำไร" }).click();
  await expect(page.getByTestId("inverse-pricing-status")).toHaveText("ยังไม่ได้เลือกเป้ากำไรขั้นต้น");
  await expect(page.getByRole("button", { name: "บันทึกรายงาน" })).toBeDisabled();

  await page.locator("#inverse-pricing-quantity").fill("0");
  await page.locator("#inverse-pricing-target").fill("0");
  await page.getByRole("button", { name: "คำนวณราคาตามเป้ากำไร" }).click();
  await expect(page.getByTestId("inverse-pricing-recommended-price")).toHaveText("ไม่ต้องเลือกราคาเมื่อจำนวนขายเป็นศูนย์");

  await page.locator("#inverse-pricing-target").fill("1");
  await page.getByRole("button", { name: "คำนวณราคาตามเป้ากำไร" }).click();
  await expect(page.getByTestId("inverse-pricing-status")).toContainText("จำนวนขายเป็นศูนย์");
  await expect(page.getByTestId("inverse-pricing-recommended-price")).toHaveText("ไม่มีราคาที่ระบบแสดงได้");
  await expect(page.getByTestId("inverse-pricing-gross-profit")).toHaveText("0.00 THB");

  await page.locator("#inverse-pricing-quantity").fill("100");
  await page.locator("#inverse-pricing-target").fill("1000000000001");
  await page.getByRole("button", { name: "คำนวณราคาตามเป้ากำไร" }).click();
  await expect(page.getByTestId("inverse-pricing-status")).toContainText("ขีดจำกัดราคาที่ระบบรองรับ");
  await expect(page.getByTestId("inverse-pricing-recommended-price")).toHaveText("ไม่มีราคาที่ระบบแสดงได้");
  await expect(page.getByRole("button", { name: "บันทึกรายงาน" })).toBeEnabled();
});

test("F09 current reviewed mismatch clears its result while an older retry preserves a newer one", async ({ page }) => {
  const saveRequestIds: string[] = [];
  await page.route("**/api/v1/experiments", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    const intent = route.request().postDataJSON() as { saveRequestId: string };
    saveRequestIds.push(intent.saveRequestId);
    if (saveRequestIds.length === 2) {
      return route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: { code: "TEMPORARY_FAILURE", message: "synthetic uncertain response", requestId: intent.saveRequestId } }),
      });
    }
    return route.fulfill({
      status: 409,
      contentType: "application/json",
      body: JSON.stringify({
        error: {
          code: "REVIEWED_RESULT_MISMATCH",
          message: "ผลที่ส่งมาไม่ตรงกับผลคำนวณจากระบบ",
          requestId: intent.saveRequestId,
        },
      }),
    });
  });

  await page.goto(DECISION_LAB_URL);
  await page.getByRole("button", { name: "หาราคาตามเป้ากำไร" }).click();
  await page.getByRole("button", { name: "ใส่ข้อมูลสังเคราะห์" }).click();
  const calculate = page.getByRole("button", { name: "คำนวณราคาตามเป้ากำไร" });
  const save = page.getByRole("button", { name: "บันทึกรายงาน" });
  await calculate.click();
  await expect(page.getByTestId("inverse-pricing-recommended-price")).toHaveText("2,000.00 THB");
  await save.click();

  await expect(page.locator("main [role='alert']:visible")).toContainText("ผลที่แสดงไม่ตรงกับผลคำนวณจากระบบ");
  await expect(page.getByTestId("inverse-pricing-result-content")).toHaveCount(0);
  await expect(save).toBeDisabled();
  await calculate.click();
  await expect(page.getByTestId("inverse-pricing-recommended-price")).toHaveText("2,000.00 THB");
  await expect(save).toBeEnabled();

  await save.click();
  await expect(page.locator("main [role='alert']:visible")).toContainText("ไม่ทราบว่าบันทึกสำเร็จหรือไม่");
  const oldRequestId = saveRequestIds[1];
  expect(oldRequestId).toBeTruthy();

  await page.locator("#inverse-pricing-target").fill("71000");
  await calculate.click();
  await expect(page.getByTestId("inverse-pricing-recommended-price")).toHaveText("2,010.00 THB");
  await expect(page.getByTestId("inverse-pricing-gross-profit")).toHaveText("71,000.00 THB");
  await page.getByRole("button", { name: "ส่งคำขอบันทึกเดิมอีกครั้ง" }).click();
  await expect(page.locator("main [role='alert']:visible")).toContainText("ไม่ตรงกับผลคำนวณจากระบบ");
  expect(saveRequestIds).toHaveLength(3);
  expect(saveRequestIds[2]).toBe(oldRequestId);
  await expect(page.getByTestId("inverse-pricing-result-content")).toBeVisible();
  await expect(page.getByTestId("inverse-pricing-recommended-price")).toHaveText("2,010.00 THB");
  await expect(save).toBeEnabled();
});

test("F09 inputs and actions stay locked while a report save is in flight", async ({ page }) => {
  let releaseSave!: () => void;
  let markSaveStarted!: () => void;
  const heldSave = new Promise<void>((resolve) => { releaseSave = resolve; });
  const saveStarted = new Promise<void>((resolve) => { markSaveStarted = resolve; });
  await page.route("**/api/v1/experiments", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    const intent = route.request().postDataJSON() as { saveRequestId: string };
    markSaveStarted();
    await heldSave;
    return route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: { code: "TEMPORARY_FAILURE", message: "synthetic uncertain response", requestId: intent.saveRequestId } }),
    });
  });

  await page.goto(DECISION_LAB_URL);
  await page.getByRole("button", { name: "หาราคาตามเป้ากำไร" }).click();
  await page.getByRole("button", { name: "ใส่ข้อมูลสังเคราะห์" }).click();
  await page.getByRole("button", { name: "คำนวณราคาตามเป้ากำไร" }).click();
  await page.getByRole("button", { name: "บันทึกรายงาน" }).click();
  await saveStarted;

  try {
    const inputs = page.locator("#inverse-pricing-form fieldset input, #inverse-pricing-form fieldset button, #inverse-pricing-form fieldset select, #inverse-pricing-form fieldset textarea");
    const controls = await inputs.all();
    expect(controls.length).toBeGreaterThan(0);
    for (const control of controls) await expect(control).toBeDisabled();
    await expect(page.locator("#inverse-pricing-quantity")).toBeDisabled();
    await expect(page.getByRole("button", { name: "ใส่ข้อมูลสังเคราะห์" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "คำนวณราคาตามเป้ากำไร" })).toBeDisabled();
    const savingStatus = page.getByTestId("inverse-pricing-saving-status");
    await expect(savingStatus).toBeVisible();
    await expect(savingStatus).toContainText("กำลังบันทึกผลชุดที่เลือกไว้");
    expect(await savingStatus.evaluate((element) => element.closest("fieldset[disabled]") === null)).toBe(true);
  } finally {
    releaseSave();
  }

  await expect(page.locator("main [role='alert']:visible")).toContainText("ไม่ทราบว่าบันทึกสำเร็จหรือไม่");
  await expect(page.locator("#inverse-pricing-quantity")).toBeEnabled();
  await expect(page.getByRole("button", { name: "คำนวณราคาตามเป้ากำไร" })).toBeEnabled();
});

test("Home chart keeps useful plot width when the hero stacks at 1024px", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 });
  await page.goto(HOME_URL);

  const proofCanvas = page.locator("#proof canvas").first();
  await expect(proofCanvas).toBeVisible();
  expect(await proofCanvas.evaluate((el) => el.getBoundingClientRect().width)).toBeGreaterThanOrEqual(128);
});

test("comparison profit text and zero axis retain readable contrast", async ({ page }) => {
  await page.goto(DECISION_LAB_URL);
  await page.getByRole("button", { name: "เปรียบเทียบทางเลือก" }).click();
  await page.getByRole("button", { name: "ใส่ข้อมูลสาธิต" }).click();
  await page.getByRole("button", { name: "เปรียบเทียบผล" }).click();

  const chart = page.locator("figure").filter({ hasText: "กำไรขั้นต้น · ฐานเทียบทางเลือก" });
  await expect(chart).toBeVisible();
  const contrast = await chart.evaluate((figure) => {
    const luminance = (color: string) => {
      const channels = color.match(/[\d.]+/g)?.slice(0, 3).map(Number);
      if (!channels || channels.length !== 3) throw new Error(`Unexpected computed color: ${color}`);
      const linear = channels.map((channel) => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
    };
    const ratio = (first: string, second: string) => {
      const a = luminance(first);
      const b = luminance(second);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    };
    const value = figure.querySelector<HTMLElement>("[data-testid='comparison-profit-value']");
    const axis = figure.querySelector<HTMLElement>("[data-testid='comparison-zero-line']");
    const bar = figure.querySelector<HTMLElement>("[data-testid='comparison-profit-bar']");
    if (!value || !axis?.parentElement || !bar) throw new Error("Expected a profit value, bar, and zero-axis line");
    return {
      profitText: ratio(getComputedStyle(value).color, getComputedStyle(figure).backgroundColor),
      zeroAxis: ratio(getComputedStyle(axis).backgroundColor, getComputedStyle(axis.parentElement).backgroundColor),
      zeroAxisOnProfit: ratio(getComputedStyle(axis).backgroundColor, getComputedStyle(bar).backgroundColor),
      axisZIndex: Number.parseInt(getComputedStyle(axis).zIndex, 10),
      barZIndex: Number.parseInt(getComputedStyle(bar).zIndex, 10) || 0,
    };
  });
  expect(contrast.profitText).toBeGreaterThanOrEqual(4.5);
  expect(contrast.zeroAxis).toBeGreaterThanOrEqual(3);
  expect(contrast.zeroAxisOnProfit).toBeGreaterThanOrEqual(3);
  expect(contrast.axisZIndex).toBeGreaterThan(contrast.barZIndex);
});

test("analysis input card ends near its action instead of stretching to result height", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(DECISION_LAB_URL);
  await page.getByRole("button", { name: "ทดลองข้อมูลสังเคราะห์: เสื้อยืดผ้าฝ้าย" }).click();
  await page.getByRole("button", { name: "คำนวณผล" }).click();
  await expect(page.getByTestId("result-gross-profit")).toHaveText("70,000.00 THB");

  const analysisForm = page.locator("form").filter({ has: page.locator("#unitPriceThb") });
  const gapBelowSubmit = await analysisForm.evaluate((form) => {
    const submit = form.querySelector<HTMLButtonElement>("button[type='submit']");
    if (!submit) throw new Error("Expected an analysis submit action");
    return form.getBoundingClientRect().bottom - submit.getBoundingClientRect().bottom;
  });
  expect(gapBelowSubmit).toBeLessThanOrEqual(40);
});

test("Long exact feasibility bounds wrap without page overflow at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto(DECISION_LAB_URL);
  await page.getByRole("button", { name: "ประเมินเป้าหมาย" }).click();
  await page.locator("#feasPrice").fill("0.01");
  await page.locator("#feasCost").fill("0");
  await page.locator("#feasStock").fill("");
  await page.locator("#feasProfit").fill(`1${"0".repeat(59)}`);
  await page.getByRole("button", { name: "คำนวณช่วงจำนวน" }).click();

  const bounds = page.getByTestId("feas-bounds");
  await expect(bounds).toContainText("ชิ้น");
  await expect(bounds).toContainText((10n ** 61n).toLocaleString("th-TH"));
  expect((await bounds.innerText()).length).toBeGreaterThan(50);
  expect(await bounds.evaluate((value) => value.scrollWidth <= value.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("a confirmed reviewed-result mismatch invalidates the current evaluation and requires reevaluation", async ({ page }) => {
  let saveRequestId = "";
  await page.route("**/api/v1/experiments", async (route) => {
    const intent = route.request().postDataJSON() as { saveRequestId: string };
    saveRequestId = intent.saveRequestId;
    await route.fulfill({
      status: 409,
      contentType: "application/json",
      body: JSON.stringify({
        error: {
          code: "REVIEWED_RESULT_MISMATCH",
          message: "ผลที่ส่งมาไม่ตรงกับผลคำนวณจากระบบ",
          requestId: intent.saveRequestId,
        },
      }),
    });
  });

  await page.goto(DECISION_LAB_URL);
  await page.getByRole("button", { name: "ทดลองข้อมูลสังเคราะห์: เสื้อยืดผ้าฝ้าย" }).click();
  await page.getByRole("button", { name: "คำนวณผล" }).click();
  await expect(page.getByTestId("result-revenue")).toHaveText("200,000.00 THB");
  await page.getByRole("button", { name: "บันทึกรายงาน" }).click();

  await expect(page.locator("main [role='alert']:visible")).toContainText("ผลที่แสดงไม่ตรงกับผลคำนวณจากระบบ");
  expect(saveRequestId).not.toBe("");
  await expect(page.getByTestId("result-revenue")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "บันทึกรายงาน" })).toBeDisabled();

  await page.getByRole("button", { name: "คำนวณผล" }).click();
  await expect(page.getByTestId("result-revenue")).toHaveText("200,000.00 THB");
  await expect(page.getByRole("button", { name: "บันทึกรายงาน" })).toBeEnabled();
});

test("a mismatch from an older uncertain save does not invalidate a newer evaluation", async ({ page }) => {
  let saveRequestId = "";
  let saveAttempts = 0;
  await page.route("**/api/v1/experiments", async (route) => {
    const intent = route.request().postDataJSON() as { saveRequestId: string };
    saveAttempts += 1;
    if (saveAttempts === 1) {
      saveRequestId = intent.saveRequestId;
      return route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: { code: "TEMPORARY_FAILURE", message: "uncertain", requestId: intent.saveRequestId } }),
      });
    }
    return route.fulfill({
      status: 409,
      contentType: "application/json",
      body: JSON.stringify({
        error: {
          code: "REVIEWED_RESULT_MISMATCH",
          message: "ผลที่ส่งมาไม่ตรงกับผลคำนวณจากระบบ",
          requestId: intent.saveRequestId,
        },
      }),
    });
  });

  await page.goto(DECISION_LAB_URL);
  await page.getByRole("button", { name: "ทดลองข้อมูลสังเคราะห์: เสื้อยืดผ้าฝ้าย" }).click();
  await page.getByRole("button", { name: "คำนวณผล" }).click();
  await expect(page.getByTestId("result-revenue")).toHaveText("200,000.00 THB");
  await page.getByRole("button", { name: "บันทึกรายงาน" }).click();
  await expect(page.locator("main [role='alert']:visible")).toContainText("ไม่ทราบว่าบันทึกสำเร็จหรือไม่");

  await page.locator("#unitPriceThb").fill("2100");
  await page.getByRole("button", { name: "คำนวณผล" }).click();
  await expect(page.getByTestId("result-revenue")).toHaveText("210,000.00 THB");
  await page.getByRole("button", { name: "ส่งคำขอบันทึกเดิมอีกครั้ง" }).click();
  await expect(page.locator("main [role='alert']:visible")).toContainText("ไม่ตรงกับผลคำนวณจากระบบ");
  expect(saveAttempts).toBe(2);
  expect(saveRequestId).not.toBe("");
  await expect(page.getByTestId("result-revenue")).toHaveText("210,000.00 THB");
  await expect(page.getByRole("button", { name: "บันทึกรายงาน" })).toBeEnabled();
});

test("an invalid save success response stays uncertain and retries the frozen intent", async ({ page }) => {
  const requestIds: string[] = [];
  await page.route("**/api/v1/experiments", async (route) => {
    const intent = route.request().postDataJSON() as {
      saveRequestId: string;
      title: string | null;
      evaluation: {
        modelVersion: string;
        schemaVersion: number;
        inputSnapshot: { analysisType: string };
        resultSnapshot: unknown;
      };
    };
    requestIds.push(intent.saveRequestId);
    if (requestIds.length === 1) {
      return route.fulfill({
        status: 502,
        contentType: "application/json",
        body: JSON.stringify({
          error: { code: "UPSTREAM_INVALID_RESPONSE", message: "บันทึกไม่ได้รับการยืนยัน", requestId: intent.saveRequestId },
        }),
      });
    }
    return route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        id: "123e4567-e89b-42d3-a456-426614174003",
        saveRequestId: intent.saveRequestId,
        title: intent.title,
        analysisType: intent.evaluation.inputSnapshot.analysisType,
        modelVersion: intent.evaluation.modelVersion,
        schemaVersion: intent.evaluation.schemaVersion,
        inputSnapshot: (route.request().postDataJSON() as { evaluation: { inputSnapshot: unknown } }).evaluation.inputSnapshot,
        resultSnapshot: intent.evaluation.resultSnapshot,
        createdAt: "2026-11-30T00:00:00.000Z",
      }),
    });
  });

  await page.goto(DECISION_LAB_URL);
  await page.getByRole("button", { name: "ทดลองข้อมูลสังเคราะห์: เสื้อยืดผ้าฝ้าย" }).click();
  await page.getByRole("button", { name: "คำนวณผล" }).click();
  await expect(page.getByTestId("result-revenue")).toHaveText("200,000.00 THB");
  await page.getByRole("button", { name: "บันทึกรายงาน" }).click();
  await expect(page.locator("main [role='alert']:visible")).toContainText("ไม่ทราบว่าบันทึกสำเร็จหรือไม่");
  await page.getByRole("button", { name: "ส่งคำขอบันทึกเดิมอีกครั้ง" }).click();
  await expect(page.getByRole("status")).toContainText("บันทึกผลการวิเคราะห์แล้ว");
  expect(requestIds).toHaveLength(2);
  expect(requestIds[1]).toBe(requestIds[0]);
});

test("PRX-05: all five Decision Lab modes retain independent drafts and expose exclusive aria-pressed state", async ({ page }) => {
  const modes = [
    { label: "วิเคราะห์การเงิน", inputSelector: "#unitPriceThb", value: "2123" },
    { label: "เปรียบเทียบทางเลือก", inputSelector: "#basePrice", value: "2234" },
    { label: "ประเมินเป้าหมาย", inputSelector: "#feasPrice", value: "2345" },
    { label: "หาราคาตามเป้ากำไร", inputSelector: "#inverse-pricing-cost", value: "1456" },
    { label: "วิเคราะห์ความอ่อนไหว", inputSelector: "#sensitivity-price", value: "2567" },
  ] as const;

  const assertExclusivePressed = async (activeLabel: string) => {
    const modeNav = page.getByRole("navigation", { name: "โหมดวิเคราะห์" });
    for (const m of modes) {
      await expect(modeNav.getByRole("button", { name: m.label })).toHaveAttribute(
        "aria-pressed",
        m.label === activeLabel ? "true" : "false",
      );
    }
  };

  await page.goto(DECISION_LAB_URL);
  await assertExclusivePressed("วิเคราะห์การเงิน");

  for (const m of modes) {
    await page.getByRole("navigation", { name: "โหมดวิเคราะห์" }).getByRole("button", { name: m.label }).click();
    await assertExclusivePressed(m.label);
    await page.locator(m.inputSelector).fill(m.value);
  }

  // Navigate away to Home and back: active mode (SENSITIVITY) and all 5 drafts must be retained
  await page.getByRole("navigation", { name: "พื้นที่ทำงานหลัก" }).getByRole("link", { name: "หน้าแรก" }).click();
  await expect(page).toHaveURL(HOME_URL);
  await page.getByRole("navigation", { name: "เมนูหลัก" }).getByRole("link", { name: "วิเคราะห์" }).click();
  await expect(page).toHaveURL(DECISION_LAB_URL);
  await assertExclusivePressed("วิเคราะห์ความอ่อนไหว");

  for (const m of modes) {
    await page.getByRole("navigation", { name: "โหมดวิเคราะห์" }).getByRole("button", { name: m.label }).click();
    await assertExclusivePressed(m.label);
    await expect(page.locator(m.inputSelector)).toHaveValue(m.value);
  }
});
