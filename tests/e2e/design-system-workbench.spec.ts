import { expect, test } from "@playwright/test";

test.use({ baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000" });

test.describe("Design System Workbench (/design-system)", () => {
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
});
