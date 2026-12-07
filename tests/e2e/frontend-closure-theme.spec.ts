import { Buffer } from "node:buffer";
import { writeFile } from "node:fs/promises";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { continueWithApprovedOrigin, installApprovedOriginForwarding } from "./approved-origin";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? process.env.APP_ORIGIN ?? "http://127.0.0.1:3000";
const REPORT_ID = "99999999-0000-4000-8000-000000000071";
const SAVE_REQUEST_ID = "99999999-0000-4000-8000-000000000072";
const PRODUCT_ID = "99999999-0000-4000-8000-000000000073";
const THEME_KEY = "pronexia.workspace-theme";
const WIDTHS = [320, 390, 768, 1024, 1440, 1920] as const;
const PRODUCT = {
  id: PRODUCT_ID,
  sku: "CLOSURE-01",
  name: "สินค้าทดสอบปิดงาน",
  category: "เสื้อผ้าและเครื่องแต่งกายสำหรับกิจกรรมกลางแจ้ง",
  unitPriceSatang: "210000",
  unitCostSatang: "125000",
  source: "DEMO",
  revision: 1,
  createdAt: "2026-12-05T00:00:00.000Z",
  updatedAt: "2026-12-05T00:00:00.000Z",
  archivedAt: null,
};

test.beforeEach(async ({ page }) => installApprovedOriginForwarding(page));

type WorkspaceRoute = {
  key: string;
  path: string;
};

const ROUTES: WorkspaceRoute[] = [
  { key: "home", path: "/" },
  { key: "products", path: "/products" },
  { key: "decision-lab", path: "/decision-lab" },
  { key: "reports", path: "/reports" },
  { key: "report-detail", path: `/reports/${REPORT_ID}` },
  { key: "design-system", path: "/design-system" },
];

async function installFixtures(page: Page) {
  let reportRecord: Record<string, unknown> | null = null;

  await page.route("**/api/v1/products**", async (route) => {
    if (route.request().method() !== "GET") return continueWithApprovedOrigin(route);
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [PRODUCT], nextCursor: null }),
    });
  });

  await page.route("**/api/v1/experiments**", async (route) => {
    if (route.request().method() !== "GET") return continueWithApprovedOrigin(route);
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === "/api/v1/experiments") {
      const summary = reportRecord && {
        id: reportRecord.id,
        saveRequestId: reportRecord.saveRequestId,
        title: reportRecord.title,
        analysisType: reportRecord.analysisType,
        modelVersion: reportRecord.modelVersion,
        schemaVersion: reportRecord.schemaVersion,
        createdAt: reportRecord.createdAt,
      };
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: summary ? [summary] : [], nextCursor: null }),
      });
    }
    if (pathname === `/api/v1/experiments/${REPORT_ID}` && reportRecord) {
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(reportRecord) });
    }
    return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: { message: "Not found" } }) });
  });

  return {
    setReportRecord(record: Record<string, unknown>) {
      reportRecord = record;
    },
  };
}

async function contrastEvidence(page: Page, home = false) {
  return page.evaluate((isHome) => {
    const shell = document.querySelector<HTMLElement>(isHome ? "[data-testid='home-world']" : "[data-testid='workspace-shell']");
    if (!shell) throw new Error("Theme surface is not mounted");
    const styles = getComputedStyle(shell);
    type Color = [number, number, number, number];
    const parseColor = (value: string): Color => {
      const hex = value.trim().match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i)?.[1];
      if (hex) {
        const shortHex = hex.length === 3 || hex.length === 4;
        const expanded = shortHex ? [...hex].map((digit) => digit + digit).join("") : hex;
        const channels = [0, 2, 4].map((offset) => Number.parseInt(expanded.slice(offset, offset + 2), 16));
        const alpha = expanded.length === 8 ? Number.parseInt(expanded.slice(6, 8), 16) / 255 : 1;
        return [...channels, alpha] as Color;
      }
      const match = value.match(/rgba?\(([^)]+)\)/i);
      if (!match) throw new Error(`Unsupported CSS color: ${value}`);
      const parts = match[1]!.replaceAll("/", " ").split(/[\s,]+/).filter(Boolean).map(Number);
      return [parts[0]!, parts[1]!, parts[2]!, parts[3] ?? 1];
    };
    const composite = (front: Color, back: Color): Color => {
      const alpha = front[3] + back[3] * (1 - front[3]);
      if (alpha === 0) return [0, 0, 0, 0];
      return [0, 1, 2].map((index) => (front[index]! * front[3] + back[index]! * back[3] * (1 - front[3])) / alpha).concat(alpha) as Color;
    };
    const luminance = (color: Color) => color.slice(0, 3).map((channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    }).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index]!, 0);
    const ratio = (foreground: Color, background: Color) => {
      const fg = luminance(foreground);
      const bg = luminance(background);
      return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
    };
    const token = (name: string) => styles.getPropertyValue(name).trim();
    const surface = parseColor(token("--px-surface"));
    const raised = parseColor(token("--px-surface-raised"));
    const pairs: Array<[string, string, string]> = [
      ["primary text / canvas", "--px-ink", "--px-canvas"],
      ["body text / surface", "--px-text", "--px-surface"],
      ["muted text / surface", "--px-muted", "--px-surface"],
      ["brand text / surface", "--px-brand-text", "--px-surface"],
      ["primary action text / action", "--px-on-action", "--px-action"],
      ["active fill text / active fill", "--px-on-active", "--px-active-fill"],
      ["active navigation / surface", "--px-active-text", "--px-surface"],
      ["focus / raised control", "--px-focus", "--px-surface-raised"],
    ];
    for (const role of ["revenue", "cost", "profit", "inventory", "negative", "unknown"]) {
      pairs.push([`${role} text / tinted surface`, `--px-${role}-text`, `--px-${role}-surface`]);
    }
    const contrast = Object.fromEntries(pairs.map(([label, foregroundToken, backgroundToken]) => {
      const foreground = parseColor(token(foregroundToken));
      const rawBackground = parseColor(token(backgroundToken));
      const base = backgroundToken === "--px-surface" || backgroundToken.endsWith("-surface")
        ? surface
        : backgroundToken === "--px-surface-raised" ? raised : parseColor(token("--px-canvas"));
      return [label, Number(ratio(foreground, composite(rawBackground, base)).toFixed(2))];
    }));
    return {
      theme: document.documentElement.dataset.workspaceTheme,
      colorScheme: styles.colorScheme,
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
      contrast,
      themeTokens: Object.fromEntries(["--px-canvas", "--px-surface", "--px-ink", "--px-muted", "--px-focus", "--px-brand-green", "--px-brand-text", "--px-action", "--px-active-fill", "--px-on-active", "--px-revenue", "--px-cost", "--px-profit", "--px-inventory", "--px-negative"].map((name) => [name, token(name)])),
    };
  }, home);
}

async function prepareReportFixture(page: Page, fixtures: Awaited<ReturnType<typeof installFixtures>>) {
  await page.goto(`${BASE_URL}/decision-lab`);
  await page.getByRole("button", { name: "ทดลองข้อมูลสังเคราะห์: เสื้อยืดผ้าฝ้าย" }).click();
  const evaluationResponse = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return url.pathname === "/api/v1/decisions/evaluate" && response.request().method() === "POST";
  });
  await page.getByRole("button", { name: "คำนวณผล" }).click();
  const response = await evaluationResponse;
  expect(response.status()).toBe(200);
  const evaluation = await response.json() as {
    modelVersion: string;
    schemaVersion: number;
    inputSnapshot: { analysisType: string };
    resultSnapshot: unknown;
  };
  fixtures.setReportRecord({
    id: REPORT_ID,
    saveRequestId: SAVE_REQUEST_ID,
    title: "รายงานตัวอย่างสำหรับตรวจธีม",
    analysisType: evaluation.inputSnapshot.analysisType,
    modelVersion: evaluation.modelVersion,
    schemaVersion: evaluation.schemaVersion,
    inputSnapshot: evaluation.inputSnapshot,
    resultSnapshot: evaluation.resultSnapshot,
    createdAt: "2026-12-05T00:00:00.000Z",
  });
}

async function resolveThemeTokenColor(page: Page, token: string) {
  return page.evaluate((name) => {
    const probe = document.createElement("span");
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }, token);
}

async function verifyRouteContent(page: Page, route: WorkspaceRoute) {
  if (route.key === "home") {
    await expect(page.getByTestId("home-world")).toBeVisible();
    await expect(page.locator("#home-hero-stage")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("[data-h02-pause='true']")).toHaveCount(0);
    await expect(page.locator('header [data-testid="home-motion-toggle"]')).toHaveCount(0);
    await expect(page.locator('footer [data-testid="home-motion-toggle"]')).toHaveCount(1);
    await expect(page.getByTestId("home-theme-select-desktop")).toHaveAttribute("data-theme-preference", /^(light|dark|system)$/);
    const previewColors = await page.getByTestId("home-hero-decision-preview").evaluate((preview) => {
      const eyebrow = preview.querySelector("div:first-child span:first-child");
      const values = [...preview.querySelectorAll("dl dd span")];
      if (!eyebrow || values.length !== 3) throw new Error("Home financial preview text is incomplete");
      return {
        eyebrow: getComputedStyle(eyebrow).color,
        values: values.map((value) => getComputedStyle(value).color),
      };
    });
    expect(previewColors.eyebrow).toBe(await resolveThemeTokenColor(page, "--px-brand-text"));
    expect(previewColors.values).toEqual([
      await resolveThemeTokenColor(page, "--px-profit-text"),
      await resolveThemeTokenColor(page, "--px-profit-text"),
      await resolveThemeTokenColor(page, "--px-negative-text"),
    ]);

    const inactiveDot = page.locator('[data-h02-dot]:not([aria-pressed="true"])').first();
    await inactiveDot.scrollIntoViewIfNeeded();
    const dotMark = inactiveDot.locator("span");
    await page.mouse.move(0, 0);
    await expect.poll(() => dotMark.evaluate((mark) => getComputedStyle(mark).backgroundColor))
      .toBe(await resolveThemeTokenColor(page, "--px-muted"));
    await inactiveDot.hover();
    await expect.poll(() => dotMark.evaluate((mark) => getComputedStyle(mark).backgroundColor))
      .toBe(await resolveThemeTokenColor(page, "--px-ink"));
  } else if (route.key === "products") {
    await expect(page.getByTestId("products-list-region").getByRole("button", {
      name: `ตรวจสอบสินค้า ${PRODUCT.name}`,
      exact: true,
    })).toBeVisible();
    await expect(page.getByTestId("inspector-product-name")).toHaveText(PRODUCT.name);
    await page.getByTestId("products-analytics-toggle").click();
    await expect(page.getByTestId("products-catalog-analytics")).toBeVisible();
    await page.getByTestId("catalog-category-breakdown-plot").scrollIntoViewIfNeeded();
    await expect(page.getByRole("img", { name: /จำนวนสินค้าตามหมวดหมู่/ })).toBeVisible();
    const scatterReadout = page.getByTestId("catalog-scatter-readout");
    await scatterReadout.locator("summary").click();
    const readoutScroll = scatterReadout.locator("div.overflow-auto");
    const tableScroll = await readoutScroll.evaluate((element) => ({
      overflowX: getComputedStyle(element).overflowX,
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    }));
    expect(tableScroll.overflowX).toBe("auto");
    expect(tableScroll.scrollWidth).toBeGreaterThan(tableScroll.clientWidth);
  } else if (route.key === "decision-lab") {
    await expect(page.getByTestId("decision-studio-main")).toBeVisible();
    await page.getByRole("button", { name: "ทดลองข้อมูลสังเคราะห์: เสื้อยืดผ้าฝ้าย" }).click();
    await page.getByRole("button", { name: "คำนวณผล" }).click();
    await expect(page.getByTestId("result-revenue")).toHaveText("200,000.00 THB");
    await expect(page.getByRole("img", { name: /โครงสร้างการเงิน/ })).toBeVisible();
    for (const mode of ["เปรียบเทียบทางเลือก", "ประเมินเป้าหมาย", "หาราคาตามเป้ากำไร", "วิเคราะห์ความอ่อนไหว"]) {
      const button = page.getByRole("button", { name: mode });
      await button.click();
      await expect(button).toHaveAttribute("aria-pressed", "true");
    }
    await page.locator("#sensitivity-target").fill("123456789.12");
    await page.locator("#sensitivity-sweep").fill("1600, 1800, 2000");
    await page.getByRole("button", { name: "คำนวณความอ่อนไหว" }).click();
    await expect(page.getByRole("img", { name: /กราฟความอ่อนไหว/ })).toBeVisible();
    await expect(page.getByTestId("sensitivity-result-content")).toContainText("123,456,789.12");
    // Capture after the shared ECharts update animation (800 ms) settles so the target line and its annotation are reviewed in their final geometry.
    await page.waitForTimeout(850);
  } else if (route.key === "reports") {
    await expect(page.getByRole("link", { name: "รายงานตัวอย่างสำหรับตรวจธีม" })).toBeVisible();
  } else if (route.key === "report-detail") {
    await expect(page.getByRole("heading", { name: "ผลที่บันทึกไว้" })).toBeVisible();
    await expect(page.getByTestId("report-analysis-composition")).toBeVisible();
    await expect(page.getByRole("img", { name: /โครงสร้างการเงิน/ })).toBeVisible();
  } else {
    await expect(page.getByRole("heading", { name: "PRONEXIA · Design System Workbench" })).toBeVisible();
  }
}

test("All six routes retain Light and Dark themes across responsive widths with readable financial data", async ({ page }, testInfo: TestInfo) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "light" });
  const fixtures = await installFixtures(page);
  await page.goto(`${BASE_URL}/decision-lab`);
  await page.getByTestId("workspace-theme-select").locator('[data-theme-option="light"]').click();
  await prepareReportFixture(page, fixtures);

  const evidence: Array<Record<string, unknown>> = [];
  const responsiveEvidence: Array<Record<string, unknown>> = [];
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto(`${BASE_URL}/products`);
    const themeSelect = page.getByTestId("workspace-theme-select");
    if (theme === "dark") {
      const darkBtn = themeSelect.locator('[data-theme-option="dark"]');
      await darkBtn.focus();
      expect(await darkBtn.evaluate((element) => element.matches(":focus-visible"))).toBe(true);
      await page.keyboard.press("Enter");
      await expect(themeSelect).toHaveAttribute("data-theme-preference", "dark");
    } else {
      await themeSelect.locator(`[data-theme-option="${theme}"]`).click();
    }
    await expect(themeSelect).toHaveAttribute("data-theme-preference", theme);

    for (const route of ROUTES) {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`${BASE_URL}${route.path}`);
      if (route.key === "home") {
        await expect(page.getByTestId("home-world")).toBeVisible();
        await expect(page.getByTestId("home-theme-select-desktop")).toHaveAttribute("data-theme-preference", theme);
      } else {
        await expect(page.getByTestId("workspace-shell")).toBeVisible();
        await expect(page.getByTestId("workspace-theme-select")).toHaveAttribute("data-theme-preference", theme);
      }
      await verifyRouteContent(page, route);

      const measured = await contrastEvidence(page, route.key === "home");
      expect(measured.theme).toBe(theme);
      expect(measured.colorScheme).toBe(theme);
      expect(measured.documentWidth).toBeLessThanOrEqual(measured.viewportWidth);
      expect(measured.themeTokens["--px-brand-green"]).toBe("#2e5c47");
      expect(measured.themeTokens["--px-action"]).toBe("#2e5c47");
      expect(measured.themeTokens["--px-active-fill"]).toBe(theme === "dark" ? "#d8f675" : "#2e5c47");
      expect(measured.themeTokens["--px-revenue"]).toBe("#1fb8f9");
      expect(measured.themeTokens["--px-cost"]).toBe("#f9851f");
      expect(measured.themeTokens["--px-profit"]).toBe("#22c55e");
      expect(measured.themeTokens["--px-inventory"]).toBe("#7127f1");
      expect(measured.themeTokens["--px-negative"]).toBe("#f42547");
      for (const [label, value] of Object.entries(measured.contrast)) {
        expect(value, `${theme} ${route.key}: ${label}`).toBeGreaterThanOrEqual(4.5);
      }
      evidence.push({ route: route.path, ...measured });
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      await page.screenshot({ path: testInfo.outputPath(`workspace-${theme}-${route.key}-390.png`), fullPage: true });
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
        const scroll = await page.evaluate(() => ({
          documentWidth: document.documentElement.scrollWidth,
          viewportWidth: window.innerWidth,
          overflowCandidates: [...document.body.querySelectorAll<HTMLElement>("*")]
            .map((element) => {
              const rect = element.getBoundingClientRect();
              return {
                tag: element.tagName.toLowerCase(),
                testId: element.dataset.testid ?? null,
                className: typeof element.className === "string" ? element.className : element.getAttribute("class"),
                left: Math.round(rect.left),
                right: Math.round(rect.right),
                width: Math.round(rect.width),
                scrollWidth: element.scrollWidth,
                clientWidth: element.clientWidth,
              };
            })
            .filter((element) => element.right > window.innerWidth + 1 || element.left < -1 || element.scrollWidth > element.clientWidth + 1)
            .sort((left, right) => right.right - left.right)
            .slice(0, 20),
        }));
        responsiveEvidence.push({
          route: route.path,
          theme,
          viewportWidth: scroll.viewportWidth,
          documentWidth: scroll.documentWidth,
          overflowCandidates: scroll.overflowCandidates,
        });
        if (scroll.documentWidth > scroll.viewportWidth) {
          await testInfo.attach(`overflow-${theme}-${route.key}-${width}`, {
            body: Buffer.from(JSON.stringify(scroll, null, 2)),
            contentType: "application/json",
          });
        }
        if ((route.key === "home" || route.key === "products" || route.key === "decision-lab") && (width === 320 || width === 1920)) {
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
          await page.screenshot({ path: testInfo.outputPath(`workspace-${theme}-${route.key}-${width}.png`), fullPage: true });
        }
        expect(
          scroll.documentWidth,
          `${theme} ${route.key} overflows at ${width}px: ${JSON.stringify(scroll.overflowCandidates)}`,
        ).toBeLessThanOrEqual(scroll.viewportWidth);
      }
    }
  }
  const routeEvidence = { contrastAt390: evidence, responsiveWidths: responsiveEvidence };
  await writeFile(testInfo.outputPath("workspace-theme-and-contrast-evidence.json"), JSON.stringify(routeEvidence, null, 2), "utf8");
  await testInfo.attach("workspace-theme-and-contrast-evidence", {
    body: Buffer.from(JSON.stringify(routeEvidence, null, 2)),
    contentType: "application/json",
  });
});

test("System preference applies before hydration and stays shared across Home and Workspace", async ({ page }, testInfo: TestInfo) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await installFixtures(page);
  await page.addInitScript((storageKey) => {
    try {
      if (localStorage.getItem(storageKey) === null) localStorage.setItem(storageKey, "system");
    } catch {}
    const timeline: Array<{ theme: string; readyState: DocumentReadyState }> = [];
    Object.defineProperty(window, "__pronexiaThemeTimeline", { value: timeline, configurable: true });
    const recordFirstTheme = () => {
      const theme = document.documentElement?.dataset.workspaceTheme;
      if (theme && timeline.length === 0) timeline.push({ theme, readyState: document.readyState });
    };
    recordFirstTheme();
    new MutationObserver(recordFirstTheme).observe(document, {
      attributes: true,
      childList: true,
      subtree: true,
      attributeFilter: ["data-workspace-theme"],
    });
  }, THEME_KEY);

  const initialDocument = await page.goto(`${BASE_URL}/products`);
  const initialMarkup = await initialDocument?.text();
  expect(initialMarkup).toContain("self.__next_s");
  expect(initialMarkup).toContain("pronexia-workspace-theme-bootstrap");
  await expect(page.getByTestId("products-list-region").getByRole("button", {
    name: `ตรวจสอบสินค้า ${PRODUCT.name}`,
    exact: true,
  })).toBeVisible();
  await expect(page.getByTestId("inspector-product-name")).toHaveText(PRODUCT.name);
  await page.getByTestId("products-analytics-toggle").click();
  const catalogChart = page.getByRole("img", { name: /จำนวนสินค้าตามหมวดหมู่/ });
  await expect(catalogChart).toBeVisible();
  await expect(page.getByTestId("workspace-theme-select")).toHaveAttribute("data-theme-preference", "system");
  await expect.poll(() => page.evaluate(() => (window as Window & { __pronexiaThemeTimeline?: Array<{ theme: string; readyState: DocumentReadyState }> }).__pronexiaThemeTimeline?.[0]?.theme))
    .toBe("dark");
  const firstThemeEvidence = await page.evaluate(() => (window as Window & { __pronexiaThemeTimeline?: Array<{ theme: string; readyState: DocumentReadyState }> }).__pronexiaThemeTimeline?.[0]);
  await expect.poll(() => page.locator("[data-testid='workspace-shell']").evaluate((shell) => getComputedStyle(shell).colorScheme)).toBe("dark");

  await page.getByTestId("workspace-theme-select").locator('[data-theme-option="light"]').click();
  await expect(page.locator("[data-testid='workspace-shell']")).toHaveCSS("color-scheme", "light");
  expect(await page.evaluate((storageKey) => localStorage.getItem(storageKey), THEME_KEY)).toBe("light");
  await page.reload();
  await expect(page.getByTestId("workspace-theme-select")).toHaveAttribute("data-theme-preference", "light");
  await expect(page.locator("[data-testid='workspace-shell']")).toHaveCSS("color-scheme", "light");
  await page.getByTestId("products-analytics-toggle").click();
  await expect(catalogChart).toBeVisible();

  await page.getByTestId("workspace-theme-select").locator('[data-theme-option="system"]').click();
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("[data-testid='workspace-shell']")).toHaveCSS("color-scheme", "light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("[data-testid='workspace-shell']")).toHaveCSS("color-scheme", "dark");
  await expect(catalogChart).toBeVisible();

  await page.getByRole("link", { name: "หน้าแรก", exact: true }).click();
  await expect(page).toHaveURL(`${BASE_URL}/`);
  await expect(page.getByTestId("home-world")).toBeVisible();
  const homeTheme = page.getByTestId("home-theme-select-mobile");
  await page.getByTestId("home-menu-toggle").click();
  await expect(homeTheme).toHaveAttribute("data-theme-preference", "system");
  const homeAppearance = await page.evaluate(() => {
    const stage = document.querySelector<HTMLElement>("#home-hero-stage");
    const home = document.querySelector<HTMLElement>("[data-testid='home-world']");
    if (!stage || !home) throw new Error("Home theme surface is missing");
    return {
      background: getComputedStyle(stage).backgroundColor,
      canvasBackground: getComputedStyle(home).backgroundColor,
      colorScheme: getComputedStyle(home).colorScheme,
      preference: document.documentElement.dataset.workspaceThemePreference,
      workspaceTheme: document.documentElement.dataset.workspaceTheme,
    };
  });
  expect(homeAppearance).toMatchObject({ colorScheme: "dark", preference: "system", workspaceTheme: "dark" });
  expect(homeAppearance.background).toBe(homeAppearance.canvasBackground);
  await page.keyboard.press("Escape");
  await page.screenshot({ path: testInfo.outputPath("home-system-dark-390.png"), fullPage: true });

  await page.getByTestId("home-menu-toggle").click();
  await homeTheme.locator('[data-theme-option="light"]').click();
  await expect(page.locator("html")).toHaveAttribute("data-workspace-theme", "light");
  expect(await page.evaluate((storageKey) => localStorage.getItem(storageKey), THEME_KEY)).toBe("light");
  const explicitHomeLight = await page.evaluate(() => {
    const stage = document.querySelector<HTMLElement>("#home-hero-stage");
    const home = document.querySelector<HTMLElement>("[data-testid='home-world']");
    if (!stage || !home) throw new Error("Home theme surface is missing");
    return {
      background: getComputedStyle(stage).backgroundColor,
      canvasBackground: getComputedStyle(home).backgroundColor,
      preference: document.documentElement.dataset.workspaceThemePreference,
      workspaceTheme: document.documentElement.dataset.workspaceTheme,
    };
  });
  expect(explicitHomeLight.background).toBe(explicitHomeLight.canvasBackground);
  expect(explicitHomeLight).toMatchObject({ preference: "light", workspaceTheme: "light" });
  await page.keyboard.press("Escape");
  await page.screenshot({ path: testInfo.outputPath("home-explicit-light-390.png"), fullPage: true });

  await page.getByTestId("home-menu-toggle").click();
  await homeTheme.locator('[data-theme-option="system"]').click();
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-workspace-theme", "light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-workspace-theme", "dark");
  await expect(homeTheme).toHaveAttribute("data-theme-preference", "system");
  await page.keyboard.press("Escape");
  const systemHomeEvidence = await page.evaluate(() => ({
    colorScheme: getComputedStyle(document.querySelector<HTMLElement>("[data-testid='home-world']")!).colorScheme,
    workspaceTheme: document.documentElement.dataset.workspaceTheme,
    preference: document.documentElement.dataset.workspaceThemePreference,
  }));
  expect(systemHomeEvidence).toMatchObject({ colorScheme: "dark", workspaceTheme: "dark", preference: "system" });
  await page.screenshot({ path: testInfo.outputPath("home-system-followed-os-dark-390.png"), fullPage: true });

  await page.goto(`${BASE_URL}/products`);
  await expect(page.getByTestId("workspace-theme-select")).toHaveAttribute("data-theme-preference", "system");
  await expect(page.locator("[data-testid='workspace-shell']")).toHaveCSS("color-scheme", "dark");

  const systemEvidence = {
    firstAppliedTheme: firstThemeEvidence,
    explicitLightPersistedFromWorkspace: true,
    explicitLightPersistedFromHome: true,
    systemChangedOnWorkspace: ["light", "dark"],
    systemChangedOnHome: ["light", "dark"],
    homeSystemDark: systemHomeEvidence,
  };
  await writeFile(testInfo.outputPath("shared-system-preference-evidence.json"), JSON.stringify(systemEvidence, null, 2), "utf8");
  await testInfo.attach("workspace-system-preference-evidence", {
    body: Buffer.from(JSON.stringify(systemEvidence, null, 2)),
    contentType: "application/json",
  });
});

test("migrated Workspace charts honor OS reduced motion and live preference changes", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFixtures(page);
  await page.goto(`${BASE_URL}/products`);
  await page.getByTestId("products-analytics-toggle").click();

  const chart = page.getByTestId("catalog-price-cost-scatter-plot").getByRole("img");
  await expect(chart.locator("canvas")).toHaveCount(1);
  await expect(chart).toHaveAttribute("data-reduced-motion", "true");

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(chart).toHaveAttribute("data-reduced-motion", "false");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(chart).toHaveAttribute("data-reduced-motion", "true");
});

test("Reports and Report Detail keep a labeled busy state until the response settles", async ({ page }) => {
  test.setTimeout(30_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  let releaseList!: () => void;
  let releaseDetail!: () => void;
  const listGate = new Promise<void>((resolve) => { releaseList = resolve; });
  const detailGate = new Promise<void>((resolve) => { releaseDetail = resolve; });

  await page.route("**/api/v1/experiments?**", async (route) => {
    await listGate;
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [], nextCursor: null }) });
  });
  await page.route(`**/api/v1/experiments/${REPORT_ID}`, async (route) => {
    await detailGate;
    await route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: { message: "Not found" } }) });
  });

  await page.goto(`${BASE_URL}/reports`);
  const listLoading = page.getByTestId("reports-loading");
  await expect(listLoading).toBeVisible();
  await expect(listLoading).toHaveAttribute("aria-busy", "true");
  await expect(listLoading).toContainText("กำลังโหลดรายงาน");
  expect(await listLoading.locator("[aria-hidden='true']").count()).toBeGreaterThanOrEqual(3);
  expect(await listLoading.locator("[aria-hidden='true']").evaluateAll((nodes) => nodes.every((node) => getComputedStyle(node).animationName === "none"))).toBe(true);
  releaseList();
  await expect(page.getByRole("heading", { name: "ยังไม่มีรายงานที่บันทึกไว้" })).toBeVisible();

  await page.goto(`${BASE_URL}/reports/${REPORT_ID}`);
  const detailLoading = page.getByTestId("report-detail-loading");
  await expect(detailLoading).toBeVisible();
  await expect(detailLoading).toHaveAttribute("aria-busy", "true");
  await expect(detailLoading).toContainText("กำลังเปิดรายงาน");
  expect(await detailLoading.locator("[aria-hidden='true']").count()).toBeGreaterThanOrEqual(3);
  expect(await detailLoading.locator("[aria-hidden='true']").evaluateAll((nodes) => nodes.every((node) => getComputedStyle(node).animationName === "none"))).toBe(true);
  releaseDetail();
  await expect(detailLoading).toBeHidden();
  await expect(page.locator("main [role='alert']:visible")).toContainText("ไม่พบรายงานนี้");
});
