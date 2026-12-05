import { expect, test } from "@playwright/test";
import { continueWithApprovedOrigin, installApprovedOriginForwarding } from "./approved-origin";

test.beforeEach(async ({ page }) => installApprovedOriginForwarding(page));

test.use({ baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000" });

test.describe("Design System Workbench (/design-system)", () => {
  test("material specimens retain independent density, depth, focus and opaque fallback", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/design-system");
    await page.getByRole("button", { name: /Material System/i }).click();
    for (const width of [320, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      for (const id of ["a", "d", "e"]) {
        const normal = page.getByTestId(`material-${id}-normal`);
        const compact = page.getByTestId(`material-${id}-compact`);
        await expect(normal).toBeVisible();
        await expect(compact).toBeVisible();
        expect(await normal.evaluate((el) => getComputedStyle(el).paddingTop)).toBe("20px");
        expect(await compact.evaluate((el) => getComputedStyle(el).paddingTop)).toBe("12px");
        const normalShadow = await normal.evaluate((el) => getComputedStyle(el).boxShadow);
        const compactShadow = await compact.evaluate((el) => getComputedStyle(el).boxShadow);
        expect(normalShadow).toContain("inset");
        expect(compactShadow).toContain("inset");
        expect(compactShadow).not.toBe(normalShadow);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    const opaque = page.getByTestId("material-d-opaque-fallback");
    const background = await opaque.evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(background).not.toContain("rgba(");
    expect(background).toContain("linear-gradient");
    const normal = page.getByTestId("material-a-normal");
    const identities = await Promise.all(["a", "d", "e"].map((id) => page.getByTestId(`material-${id}-normal`).evaluate((el) => getComputedStyle(el).backgroundImage)));
    expect(new Set(identities).size).toBe(3);
    const nested = page.getByTestId("material-standard-child");
    expect(await nested.evaluate((el) => getComputedStyle(el).boxShadow)).toBe(await normal.evaluate((el) => getComputedStyle(el).boxShadow));
    expect(await normal.locator("p").first().evaluate((el) => getComputedStyle(el).position)).toBe("static");
    const focus = page.getByTestId("material-interactive-focus");
    const unfocusedShadow = await focus.evaluate((el) => getComputedStyle(el).boxShadow);
    await page.keyboard.press("Tab");
    await focus.focus();
    await expect(focus).toBeFocused();
    expect(await focus.evaluate((el) => getComputedStyle(el).outlineWidth)).toBe("3px");
    await expect.poll(() => focus.evaluate((el) => getComputedStyle(el, "::after").boxShadow)).toContain("rgb(17, 19, 18) 0px 0px 0px 5px");
    expect(await focus.evaluate((el) => getComputedStyle(el).boxShadow)).toBe(unfocusedShadow);
    await focus.hover();
    expect(await focus.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
    expect(await focus.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
    const glassFocus = page.getByTestId("material-glass-focus");
    const glassUnfocused = await glassFocus.evaluate((el) => getComputedStyle(el, "::after").boxShadow);
    await glassFocus.focus();
    await expect(glassFocus).toBeFocused();
    expect(await glassFocus.evaluate((el) => el.matches(":focus-visible"))).toBe(true);
    await expect.poll(() => glassFocus.evaluate((el) => getComputedStyle(el, "::after").boxShadow)).toContain("rgb(17, 19, 18) 0px 0px 0px 5px");
    const glassFocused = await glassFocus.evaluate((el) => getComputedStyle(el, "::after").boxShadow);
    expect(glassFocused).toContain("inset");
    expect(glassFocused).toContain("rgb(17, 19, 18) 0px 0px 0px 5px");
    expect(glassFocused).not.toBe(glassUnfocused);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "reduce" }] });
    expect(await page.evaluate(() => matchMedia("(prefers-reduced-transparency: reduce)").matches)).toBe(true);
    expect(await page.getByTestId("material-d-normal").evaluate((el) => getComputedStyle(el).backgroundImage)).not.toContain("rgba(");
    await cdp.detach();
  });

  test("exposes all 15 categories and verifies interactive keyboard/focus/motion behaviors", async ({ page }) => {
    await page.goto("/design-system");

    const categoryButtons = page.locator("nav[aria-label] button");
    await expect(categoryButtons.first()).toBeVisible();
    const count = await categoryButtons.count();
    expect(count).toBeGreaterThanOrEqual(15);

    // 1. Switch to Category 04: UI Components
    await page.getByRole("button", { name: /UI Components/i }).click();

    // Interactive DsButton Workbench
    await expect(page.getByText("Interactive Button Workbench (DsButton)")).toBeVisible();
    await page.getByRole("button", { name: "danger", exact: true }).click();
    await page.getByRole("button", { name: "size:lg", exact: true }).click();
    await expect(page.getByText('variant="danger" size="lg" loading={false}')).toBeVisible();

    // DsTabs ArrowRight keyboard switching
    const overviewTab = page.getByRole("tab", { name: "ภาพรวม" });
    const apiTab = page.getByRole("tab", { name: "Props API" });
    await expect(overviewTab).toHaveAttribute("aria-selected", "true");
    await overviewTab.focus();
    await page.keyboard.press("ArrowRight");
    await expect(apiTab).toHaveAttribute("aria-selected", "true");
    await expect(apiTab).toBeFocused();

    // DsDropdownMenu open + Escape focus return
    const menuTrigger = page.getByRole("button", { name: "เมนูการดำเนินการ" });
    await menuTrigger.click();
    await expect(page.getByRole("menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toBeHidden();
    await expect(menuTrigger).toBeFocused();

    // DsDrawer open + Escape focus return
    const drawerTrigger = page.getByRole("button", { name: "เปิด Drawer" });
    await drawerTrigger.click();
    await expect(page.getByRole("dialog", { name: /ตัวอย่าง Drawer/i })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: /ตัวอย่าง Drawer/i })).toBeHidden();
    await expect(drawerTrigger).toBeFocused();

    // New foundation primitives: DsToggleButton, DsToast, DsAlertDialog
    const toggleBtn = page.getByRole("button", { name: /โหมดเปรียบเทียบ/i });
    await expect(toggleBtn).toHaveAttribute("aria-pressed", "false");
    await toggleBtn.click();
    await expect(toggleBtn).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("button", { name: "แสดง Toast" }).click();
    await expect(page.getByText("บันทึกการตั้งค่าตัวอย่างสำเร็จ")).toBeVisible();
    await page.getByRole("button", { name: "ปิดการแจ้งเตือน" }).click();
    await expect(page.getByText("บันทึกการตั้งค่าตัวอย่างสำเร็จ")).toHaveCount(0);

    const alertTrigger = page.getByRole("button", { name: "เปิด AlertDialog" });
    await alertTrigger.click();
    await expect(page.getByRole("alertdialog", { name: /ยืนยันการลบรายการตัวอย่าง/i })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(alertTrigger).toBeFocused();

    // 2. Switch to Category 09: Motion & Creative Effects
    await page.getByRole("button", { name: /Motion & Creative Effects/i }).click();
    const indicator = page.getByTestId("motion-duration-indicator");
    await expect(indicator).toBeVisible();

    await page.getByRole("button", { name: "420ms", exact: true }).click();
    const duration420 = await indicator.evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(duration420).toBe("0.42s");

    await page.getByRole("button", { name: "ซ่อน Stagger" }).click();
    await expect(page.getByRole("button", { name: "แสดง Stagger" })).toBeVisible();
    await page.getByRole("button", { name: "เล่นซ้ำพาร์ติเคิล (Replay)" }).click();
  });

  test("respects prefers-reduced-motion on Motion workbench", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/design-system");
    await page.getByRole("button", { name: /Motion & Creative Effects/i }).click();

    const indicator = page.getByTestId("motion-duration-indicator");
    await expect(indicator).toBeVisible();
    const transitionProp = await indicator.evaluate((el) => getComputedStyle(el).transitionProperty);
    expect(transitionProp).toBe("none");
  });

  test("maintains zero horizontal overflow across all 6 approved responsive widths", async ({ page }) => {
    const widths = [320, 390, 768, 1024, 1440, 1920];
    await page.goto("/design-system");
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(0);
    }
  });

  test("D06 lifecycle unmounts DecisionStudio off /decision-lab while retaining drafts across all 5 modes", async ({ page }) => {
    await page.goto("/decision-lab");
    await expect(page.getByTestId("decision-studio-main")).toBeVisible();

    // 1. ANALYSIS draft
    await page.getByRole("textbox").first().fill("D06 Analysis Draft");
    await expect(page.getByRole("textbox").first()).toHaveValue("D06 Analysis Draft");

    // 2. COMPARISON draft
    await page.getByRole("button", { name: "เปรียบเทียบทางเลือก" }).click();
    await page.getByRole("textbox").first().fill("D06 Comparison Draft");
    await expect(page.getByRole("textbox").first()).toHaveValue("D06 Comparison Draft");

    // 3. FEASIBILITY draft
    await page.getByRole("button", { name: "ประเมินเป้าหมาย" }).click();
    await page.getByRole("textbox").first().fill("D06 Feasibility Draft");
    await expect(page.getByRole("textbox").first()).toHaveValue("D06 Feasibility Draft");

    // 4. INVERSE_PRICING draft
    await page.getByRole("button", { name: "หาราคาตามเป้ากำไร" }).click();
    await page.getByRole("textbox").first().fill("D06 Inverse Draft");
    await expect(page.getByRole("textbox").first()).toHaveValue("D06 Inverse Draft");

    // 5. SENSITIVITY draft
    await page.getByRole("button", { name: "วิเคราะห์ความอ่อนไหว" }).click();
    await page.getByRole("textbox").first().fill("D06 Sensitivity Draft");
    await expect(page.getByRole("textbox").first()).toHaveValue("D06 Sensitivity Draft");

    // Navigate away to Home — DecisionStudio must be completely unmounted (not merely hidden)
    await page.getByRole("link", { name: "กลับไปยังหน้าแรก PRONEXIA" }).first().click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId("decision-studio-main")).toHaveCount(0);

    // Navigate back to Decision Lab — active mode (SENSITIVITY) and all 4 other modes must retain their drafts
    await page.getByRole("link", { name: /วิเคราะห์|Decision Lab/i }).first().click();
    await expect(page).toHaveURL(/\/decision-lab$/);
    await expect(page.getByTestId("decision-studio-main")).toBeVisible();
    await expect(page.getByRole("textbox").first()).toHaveValue("D06 Sensitivity Draft");

    await page.getByRole("button", { name: "หาราคาตามเป้ากำไร" }).click();
    await expect(page.getByRole("textbox").first()).toHaveValue("D06 Inverse Draft");

    await page.getByRole("button", { name: "ประเมินเป้าหมาย" }).click();
    await expect(page.getByRole("textbox").first()).toHaveValue("D06 Feasibility Draft");

    await page.getByRole("button", { name: "เปรียบเทียบทางเลือก" }).click();
    await expect(page.getByRole("textbox").first()).toHaveValue("D06 Comparison Draft");

    await page.getByRole("button", { name: "วิเคราะห์การเงิน" }).click();
    await expect(page.getByRole("textbox").first()).toHaveValue("D06 Analysis Draft");
  });

  test("WORKSPACE-001 desktop shell bounds viewport, collapses sidebar cleanly, and avoids horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/products");

    const shell = page.getByTestId("workspace-shell");
    await expect(shell).toHaveAttribute("data-sidebar-expanded", "true");

    // Document height stays bound to viewport on desktop while #workspace-content owns scrolling
    const docScrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    expect(docScrollHeight).toBeLessThanOrEqual(900);

    // Collapse & expand sidebar rail
    await page.getByRole("button", { name: "ย่อเมนูหลัก" }).click();
    await expect(shell).toHaveAttribute("data-sidebar-expanded", "false");
    await page.getByRole("button", { name: "ขยายเมนูหลัก" }).click();
    await expect(shell).toHaveAttribute("data-sidebar-expanded", "true");

    // Zero horizontal overflow at 1280x720 and 390x844
    for (const vp of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(vp);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `overflow at ${vp.width}x${vp.height}`).toBeLessThanOrEqual(0);
    }
  });

  test("WORKSPACE-003 SensitivityChart plots uneven numeric sweep intervals proportionally", async ({ page }) => {
    await page.goto("/decision-lab");
    await page.getByRole("button", { name: "วิเคราะห์ความอ่อนไหว" }).click();

    const sweepInput = page.locator("#sensitivity-sweep");
    await sweepInput.fill("1000, 1200, 2000, 2500");
    await page.getByRole("button", { name: "คำนวณความอ่อนไหว" }).click();

    const chart = page.getByTestId("sensitivity-chart");
    await expect(chart).toHaveAttribute("data-axis-scale", "numeric");
    const plot = chart.getByTestId("sensitivity-numeric-plot");
    await expect(plot).toHaveAttribute("data-chart-point-count", "4");
    await expect(plot.locator("canvas")).toBeVisible();
    await expect(chart.getByRole("img", { name: /กราฟความอ่อนไหว 4 จุด/ })).toBeVisible();
    const points = await chart.getByTestId("sensitivity-point-row").evaluateAll((rows) => rows.map((row) => ({
      axis: Number(row.getAttribute("data-axis-value")),
      x: Number(row.getAttribute("data-chart-x")),
    })));
    expect(points.map((point) => point.axis)).toEqual([100000, 120000, 200000, 250000]);
    const ratio = (points[1].x - points[0].x) / (points[3].x - points[0].x);
    // 200 / 1500 = 0.1333 (numeric scale, NOT 0.3333 ordinal spacing)
    expect(ratio).toBeGreaterThan(0.1);
    expect(ratio).toBeLessThan(0.18);
  });

  test("WORKSPACE-003-R1 save settlement updates mounted UI after route unmount/remount", async ({ page }) => {
    let releaseSave!: () => void;
    const saveGate = new Promise<void>((resolve) => {
      releaseSave = resolve;
    });

    await page.route("**/api/v1/experiments", async (route) => {
      if (route.request().method() !== "POST") {
        await continueWithApprovedOrigin(route);
        return;
      }
      const body = route.request().postDataJSON();
      await saveGate;
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          id: "99999999-0000-4000-8000-000000000001",
          schemaVersion: 1,
          modelVersion: body.evaluation.modelVersion,
          analysisType: body.evaluation.inputSnapshot.analysisType,
          saveRequestId: body.saveRequestId,
          title: body.title,
          createdAt: "2026-12-01T00:00:00.000Z",
          inputSnapshot: body.evaluation.inputSnapshot,
          resultSnapshot: body.evaluation.resultSnapshot,
        }),
      });
    });

    await page.goto("/decision-lab");
    await page.getByRole("button", { name: /ทดลองข้อมูลสังเคราะห์: เสื้อยืดผ้าฝ้าย/i }).click();
    await page.getByRole("button", { name: "คำนวณผล" }).click();
    await expect(page.getByRole("button", { name: "บันทึกรายงาน" })).toBeEnabled();

    // Initiate save, then unmount DecisionStudio by navigating to Home while save is in-flight
    await page.getByRole("button", { name: "บันทึกรายงาน" }).click();
    await expect(page.getByText("กำลังบันทึกผลชุดที่เลือกไว้…")).toBeVisible();

    await page.getByRole("link", { name: "กลับไปยังหน้าแรก PRONEXIA" }).first().click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId("decision-studio-main")).toHaveCount(0);

    // Return to Decision Lab while still saving, then settle the response
    await page.getByRole("link", { name: /วิเคราะห์|Decision Lab/i }).first().click();
    await expect(page).toHaveURL(/\/decision-lab$/);
    await expect(page.getByText("กำลังบันทึกผลชุดที่เลือกไว้…")).toBeVisible();

    releaseSave();
    await expect(page.getByText("บันทึกผลการวิเคราะห์แล้ว")).toBeVisible();
    await expect(page.getByRole("link", { name: "เปิดรายงาน" })).toHaveAttribute(
      "href",
      "/reports/99999999-0000-4000-8000-000000000001",
    );
  });
});
