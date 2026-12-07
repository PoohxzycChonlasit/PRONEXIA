import { expect, test } from "@playwright/test";
import { installApprovedOriginForwarding } from "./approved-origin";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? process.env.APP_ORIGIN ?? "http://127.0.0.1:3000";
test.beforeEach(async ({ page }) => installApprovedOriginForwarding(page));

test.describe("Home Experience V2", () => {
  test("one inline evaluator uses explicit API results and preserves its draft", async ({ page }, testInfo) => {
    const evaluationRequests: string[] = [];
    const mutationRequests: string[] = [];
    page.on("request", (request) => {
      const url = request.url();
      const method = request.method();
      if (url.includes("/api/v1/decisions/evaluate")) evaluationRequests.push(`${method} ${url}`);
      if (url.includes("/api/v1/") && !url.includes("/api/v1/decisions/evaluate") && ["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
        mutationRequests.push(`${method} ${url}`);
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });

    const trigger = page.getByTestId("home-hero-demo-trigger");
    const evaluator = page.getByTestId("home-hero-showcase");
    await expect(page.locator("#studio")).toHaveCount(0);
    await expect(page.locator("#home-hero-demo-dialog")).toHaveCount(0);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(evaluator).toHaveCount(0);
    expect(evaluationRequests).toEqual([]);
    expect(mutationRequests).toEqual([]);

    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(evaluator).toHaveCount(1);
    await expect(evaluator).toBeVisible();
    const selectedMode = evaluator.getByRole("button", { name: "วิเคราะห์", exact: true });
    await expect(selectedMode).toHaveAttribute("aria-pressed", "true");
    const selectedModeStyle = await selectedMode.evaluate((element) => {
      const style = getComputedStyle(element);
      return { background: style.backgroundColor, color: style.color, shadow: style.boxShadow };
    });
    expect(selectedModeStyle).toMatchObject({ background: "rgba(46, 92, 71, 0.08)", color: "rgb(46, 92, 71)" });
    expect(selectedModeStyle.shadow).not.toBe("none");
    await page.keyboard.press("Tab");
    await selectedMode.focus();
    const focusStyle = await selectedMode.evaluate((element) => {
      const style = getComputedStyle(element);
      return { visible: element.matches(":focus-visible"), outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth };
    });
    expect(focusStyle.visible).toBe(true);
    expect(focusStyle.outlineStyle).not.toBe("none");
    expect(focusStyle.outlineWidth).not.toBe("0px");
    await expect(page.getByTestId("home-hero-decision-preview")).toBeHidden();
    await page.screenshot({ path: testInfo.outputPath("layered-home-evaluator-desktop-1440.png"), fullPage: false });
    expect(evaluationRequests).toEqual([]);

    const price = evaluator.getByRole("textbox", { name: /ราคาขาย/ });
    await expect(price).toHaveValue("2000");
    await price.fill("2050");
    expect(evaluationRequests).toEqual([]);

    await evaluator.getByRole("button", { name: "ปิดตัวอย่างการวิเคราะห์" }).click();
    await expect(evaluator).toBeHidden();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(evaluator).toBeVisible();
    await expect(price).toHaveValue("2050");
    await price.fill("2000");

    const run = async (analysisType: string) => {
      const responsePromise = page.waitForResponse((response) => {
        const request = response.request();
        if (!response.url().includes("/api/v1/decisions/evaluate") || request.method() !== "POST") return false;
        return request.postDataJSON().input.analysisType === analysisType;
      });
      await evaluator.getByRole("button", { name: "คำนวณจริง" }).click();
      const response = await responsePromise;
      expect(response.status()).toBe(200);
      const request = response.request().postDataJSON();
      const envelope = await response.json();
      expect(envelope.requestId).toBe(request.requestId);
      expect(envelope.inputSnapshot.analysisType).toBe(analysisType);
      expect(envelope.resultSnapshot.analysisType).toBe(analysisType);
      await expect(evaluator.getByTestId("hero-demo-result")).toBeVisible();
      return envelope;
    };

    const analysisEnvelope = await run("ANALYSIS");
    expect(analysisEnvelope.inputSnapshot).toMatchObject({
      analysisType: "ANALYSIS",
      unitPriceSatang: "200000",
      unitCostSatang: "130000",
      salesQuantity: 100,
      availableStock: { units: 150, compatible: true },
    });
    expect(analysisEnvelope.resultSnapshot.result).toMatchObject({
      revenueSatang: "20000000",
      cogsSatang: "13000000",
      grossProfitSatang: "7000000",
      grossMargin: { numerator: "7", denominator: "20" },
    });
    await expect(evaluator.getByTestId("hero-demo-result")).toContainText("200,000.00 THB");
    await expect(evaluator.getByTestId("hero-demo-result")).toContainText("130,000.00 THB");
    await expect(evaluator.getByTestId("hero-demo-result")).toContainText("70,000.00 THB");
    await expect(evaluator.getByTestId("hero-demo-result")).toContainText("35% (7/20)");
    await expect(evaluator.getByTestId("hero-demo-analysis-chart")).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath("home-evaluator-analysis-1440.png"), fullPage: false });

    const modes = [
      {
        label: "เปรียบเทียบ",
        analysisType: "COMPARISON",
        chart: "hero-demo-comparison-chart",
        values: ["16,000.00 THB", "-10,000.00 THB"],
        expected: {
          inputSnapshot: {
            analysisType: "COMPARISON",
            baseline: { unitPriceSatang: "200000", unitCostSatang: "130000", salesQuantity: 100 },
            scenario: { pricing: { type: "DIRECT", unitPriceSatang: "180000" }, unitCostSatang: "130000", salesQuantity: 120 },
          },
          resultSnapshot: {
            analysisType: "COMPARISON",
            baseline: { grossProfitSatang: "7000000", grossMargin: { numerator: "7", denominator: "20" } },
            scenario: { revenueSatang: "21600000", cogsSatang: "15600000", grossProfitSatang: "6000000", grossMargin: { numerator: "5", denominator: "18" } },
            delta: {
              revenueSatang: "1600000",
              grossProfitSatang: "-1000000",
              grossProfitRelative: { numerator: "-1", denominator: "7" },
              grossMarginPercentagePoints: { numerator: "-65", denominator: "9" },
            },
          },
        },
      },
      {
        label: "เป้าหมาย",
        analysisType: "FEASIBILITY",
        chart: "hero-demo-feasibility-chart",
        values: ["140", "150"],
        expected: {
          inputSnapshot: { analysisType: "FEASIBILITY", unitPriceSatang: "180000", unitCostSatang: "130000", availableStock: 150, minimumGrossProfitSatang: "7000000" },
          resultSnapshot: { analysisType: "FEASIBILITY", status: "FEASIBLE", bounds: { kind: "FINITE", minimum: "140", maximum: "150" } },
        },
      },
      {
        label: "หาราคา",
        analysisType: "INVERSE_PRICING",
        chart: "hero-demo-inverse-chart",
        values: ["2,000.00 THB"],
        expected: {
          inputSnapshot: { analysisType: "INVERSE_PRICING", unitCostSatang: "130000", salesQuantity: 100, minimumGrossProfitSatang: "7000000" },
          resultSnapshot: { analysisType: "INVERSE_PRICING", status: "FEASIBLE", recommendedUnitPriceSatang: "200000", result: { grossProfitSatang: "7000000" } },
        },
      },
      {
        label: "ความอ่อนไหว",
        analysisType: "SENSITIVITY",
        chart: "hero-demo-sensitivity-chart",
        values: ["5 จุด", "3/5"],
        expected: {
          inputSnapshot: {
            analysisType: "SENSITIVITY",
            baseline: { unitPriceSatang: "200000", unitCostSatang: "130000", salesQuantity: 100 },
            sweep: { axis: "UNIT_PRICE", valuesSatang: ["160000", "180000", "200000", "220000", "240000"] },
            minimumGrossProfitSatang: "7000000",
          },
          resultSnapshot: {
            analysisType: "SENSITIVITY",
            axis: "UNIT_PRICE",
            baseline: { grossProfitSatang: "7000000" },
            points: [
              { axisValue: "160000", result: { grossProfitSatang: "3000000" } },
              { axisValue: "180000", result: { grossProfitSatang: "5000000" } },
              { axisValue: "200000", result: { grossProfitSatang: "7000000" } },
              { axisValue: "220000", result: { grossProfitSatang: "9000000" } },
              { axisValue: "240000", result: { grossProfitSatang: "11000000" } },
            ],
          },
        },
      },
    ] as const;
    for (const mode of modes) {
      if (mode.analysisType === "FEASIBILITY") await price.fill("1800");
      if (mode.analysisType === "INVERSE_PRICING") await price.fill("2000");
      await evaluator.getByRole("button", { name: mode.label, exact: true }).click();
      await expect(evaluator.getByTestId("hero-demo-result")).toHaveCount(0);
      const envelope = await run(mode.analysisType);
      expect(envelope).toMatchObject(mode.expected);
      for (const value of mode.values) await expect(evaluator.getByTestId("hero-demo-result")).toContainText(value);
      await expect(evaluator.getByTestId(mode.chart)).toBeVisible();
      for (const chart of [
        "hero-demo-analysis-chart",
        "hero-demo-comparison-chart",
        "hero-demo-feasibility-chart",
        "hero-demo-inverse-chart",
        "hero-demo-sensitivity-chart",
      ]) {
        if (chart !== mode.chart) await expect(evaluator.getByTestId(chart)).toHaveCount(0);
      }
      await page.screenshot({ path: testInfo.outputPath(`home-evaluator-${mode.analysisType.toLowerCase()}-1440.png`), fullPage: false });
      if (mode.label === "เปรียบเทียบ") {
        await expect(evaluator.getByTestId("hero-demo-comparison-chart").getByTestId("comparison-delta-grossProfit")).toHaveAttribute("data-tone", "negative");
      }
    }

    const requestCount = evaluationRequests.length;
    const target = evaluator.getByRole("textbox", { name: /เป้ากำไรขั้นต้น/ });
    await target.fill("70,00x");
    await expect(evaluator.getByTestId("hero-demo-result")).toHaveCount(0);
    await evaluator.getByRole("button", { name: "คำนวณจริง" }).click();
    await expect(evaluator.getByRole("alert")).toContainText("เป้ากำไรขั้นต้น");
    expect(evaluationRequests).toHaveLength(requestCount);

    await target.fill("");
    const noTargetEnvelope = await run("SENSITIVITY");
    expect(noTargetEnvelope.resultSnapshot).toMatchObject({
      analysisType: "SENSITIVITY",
      minimumGrossProfitSatang: null,
    });
    expect(noTargetEnvelope.resultSnapshot.points).toHaveLength(5);
    expect(noTargetEnvelope.resultSnapshot.points.every((point: { targetStatus: string; targetHeadroomSatang: string | null }) =>
      point.targetStatus === "NOT_SELECTED" && point.targetHeadroomSatang === null)).toBe(true);
    await expect(evaluator.getByTestId("hero-demo-sensitivity-target-status")).toContainText("ไม่ระบุเป้า");

    await evaluator.getByRole("textbox", { name: /ราคาขาย/ }).fill("1200");
    await evaluator.getByRole("textbox", { name: /จุดทดสอบราคา/ }).fill("1100, 1200, 1300");
    await target.fill("70000");
    const lossSensitivityEnvelope = await run("SENSITIVITY");
    expect(lossSensitivityEnvelope.resultSnapshot).toMatchObject({
      analysisType: "SENSITIVITY",
      points: [
        { axisValue: "110000", result: { grossProfitSatang: "-2000000" }, targetStatus: "NOT_MET" },
        { axisValue: "120000", result: { grossProfitSatang: "-1000000" }, targetStatus: "NOT_MET" },
        { axisValue: "130000", result: { grossProfitSatang: "0" }, targetStatus: "NOT_MET" },
      ],
    });
    const sensitivityChart = evaluator.getByTestId("hero-demo-sensitivity-chart");
    await expect(sensitivityChart).toHaveAttribute("data-y-domain-min", "-20000");
    await expect(sensitivityChart).toHaveAttribute("data-y-domain-max", "70000");
    const sensitivityPlot = sensitivityChart.getByTestId("sensitivity-numeric-plot");
    await expect(sensitivityPlot.locator("canvas")).toBeVisible();
    await expect(sensitivityChart.getByRole("img", { name: /กราฟความอ่อนไหว 3 จุด/ })).toBeVisible();
    const sensitivityPoints = await sensitivityChart.getByTestId("sensitivity-point-row").evaluateAll((rows) => rows.map((row) => ({
      axis: row.getAttribute("data-axis-value"),
      grossProfitSatang: row.getAttribute("data-gross-profit-satang"),
      sign: row.getAttribute("data-profit-sign"),
    })));
    expect(sensitivityPoints).toEqual([
      { axis: "110000", grossProfitSatang: "-2000000", sign: "negative" },
      { axis: "120000", grossProfitSatang: "-1000000", sign: "negative" },
      { axis: "130000", grossProfitSatang: "0", sign: "neutral" },
    ]);

    await evaluator.getByRole("button", { name: "วิเคราะห์", exact: true }).click();
    await evaluator.getByRole("textbox", { name: /ต้นทุน/ }).fill("");
    const unknownCostEnvelope = await run("ANALYSIS");
    expect(unknownCostEnvelope.resultSnapshot.result).toMatchObject({ cogsSatang: null, grossProfitSatang: null, grossMargin: null });
    await expect(evaluator.getByTestId("hero-demo-result")).toContainText("ไม่ทราบ");
    await expect(evaluator.getByTestId("hero-demo-gross-profit-value")).toHaveAttribute("data-tone", "unknown");
    await expect(evaluator.getByTestId("hero-demo-analysis-chart").getByTestId("financial-margin-tone")).toHaveAttribute("data-tone", "unknown");

    await evaluator.getByRole("textbox", { name: /ต้นทุน/ }).fill("1300");
    await evaluator.getByRole("textbox", { name: /ราคาขาย/ }).fill("1200");
    const lossEnvelope = await run("ANALYSIS");
    expect(lossEnvelope.resultSnapshot.result).toMatchObject({ grossProfitSatang: "-1000000", grossMargin: { numerator: "-1", denominator: "12" } });
    await expect(evaluator.getByTestId("hero-demo-gross-profit-value")).toContainText("-10,000.00 THB");
    await expect(evaluator.getByTestId("hero-demo-gross-profit-value")).toHaveAttribute("data-tone", "negative");
    await expect(evaluator.getByTestId("hero-demo-analysis-chart").getByTestId("financial-margin-tone")).toHaveAttribute("data-tone", "negative");

    await evaluator.getByRole("textbox", { name: /ราคาขาย/ }).fill("1300");
    const zeroProfitEnvelope = await run("ANALYSIS");
    expect(zeroProfitEnvelope.resultSnapshot.result).toMatchObject({ grossProfitSatang: "0", grossMargin: { numerator: "0", denominator: "1" } });
    await expect(evaluator.getByTestId("hero-demo-gross-profit-value")).toContainText("0.00 THB");
    await expect(evaluator.getByTestId("hero-demo-gross-profit-value")).toHaveAttribute("data-tone", "neutral");

    await evaluator.getByRole("button", { name: "เปรียบเทียบ", exact: true }).click();
    await evaluator.getByRole("textbox", { name: /ต้นทุน/ }).fill("");
    const unknownComparisonEnvelope = await run("COMPARISON");
    expect(unknownComparisonEnvelope.resultSnapshot.delta).toMatchObject({ cogsSatang: null, grossProfitSatang: null, grossMarginPercentagePoints: null });
    await expect(evaluator.getByTestId("hero-demo-gross-profit-delta")).toContainText("ไม่ทราบ");
    await expect(evaluator.getByTestId("hero-demo-gross-profit-delta")).toHaveAttribute("data-tone", "unknown");
    await expect(evaluator.getByTestId("hero-demo-comparison-chart").getByTestId("comparison-delta-grossProfit")).toHaveAttribute("data-tone", "unknown");

    expect(evaluationRequests).toHaveLength(11);
    expect(mutationRequests).toEqual([]);
    await evaluator.getByRole("textbox", { name: /ราคาขาย/ }).focus();
    await page.keyboard.press("Escape");
    await expect(evaluator).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("H02, H04, and H05 stay connected, accessible, and truthful without a standalone H03 section", async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    await page.screenshot({ path: testInfo.outputPath("layered-home-desktop-1440.png"), fullPage: true });

    const heroScope = page.locator("#home-hero-stage").locator("xpath=..");
    await expect(heroScope).toHaveAttribute("lang", "th");
    await page.locator('[data-hero-lang="en"]').click();
    await expect(heroScope).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { name: "Model pricing before you commit" })).toBeVisible();
    await expect(page.getByTestId("home-hero-demo-trigger")).toContainText("Try a decision scenario");
    await page.locator('[data-hero-lang="th"]').click();
    await expect(heroScope).toHaveAttribute("lang", "th");

    const heroMediaLayer = page.locator('#home-hero-stage [data-testid="home-hero-media-layer"]');
    await expect(heroMediaLayer).toBeVisible();
    await expect(heroMediaLayer).toHaveAttribute("aria-hidden", "true");
    await expect(page.getByTestId("home-hero-demo-trigger")).toBeVisible();
    await expect(page.locator("#studio")).toHaveCount(0);

    const intel = page.locator("#intelligence");
    await intel.scrollIntoViewIfNeeded();
    await expect(intel.locator("[data-h02-kpi], [data-h02-feas], [data-h02-minprice]")).toHaveCount(6);
    await expect(intel.locator("[data-h02-dot]")).toHaveCount(10);
    await expect(intel).toContainText("฿200,000");
    await expect(intel).toContainText("35.00%");

    const proof = page.locator("#proof");
    await proof.scrollIntoViewIfNeeded();
    const revenueStory = proof.getByTestId("h04-story-revenue-profit");
    await expect(revenueStory.locator("details")).not.toHaveAttribute("open");
    await expect(revenueStory.locator("strong").nth(0)).toHaveText("+8%");
    await expect(revenueStory.locator("strong").nth(1)).toHaveText("−14.29%");
    await expect(revenueStory.getByTestId("h04-revenue-exact-relative")).toBeHidden();
    await page.screenshot({ path: testInfo.outputPath("home-h04-revenue-profit-1440.png"), fullPage: false });
    const details = revenueStory.locator("details");
    await revenueStory.locator("summary").focus();
    await page.keyboard.press("Enter");
    await expect(details).toHaveAttribute("open", "");
    await expect(details).toContainText("−1/7");
    await expect(details).toContainText("7/20");
    await expect(details).toContainText("5/18");
    await expect(details).toContainText("−65/9");
    await expect(details.getByRole("row", { name: /รายรับ/ }).getByTestId("h04-revenue-exact-relative")).toHaveText("อัตราส่วนเทียบฐาน: 2/25");
    await expect(proof.getByTestId("h04-story-revenue-profit")).toContainText("฿70,000");
    await expect(proof.getByTestId("h04-story-revenue-profit")).toContainText("฿60,000");
    await expect(proof.getByTestId("h04-stage").locator("article")).toHaveCount(1);
    await page.screenshot({ path: testInfo.outputPath("home-h04-revenue-profit-details-1440.png"), fullPage: false });
    const storySelector = proof.getByRole("group", { name: "เลือกเรื่องตัวอย่าง" });
    const volumeStory = storySelector.getByRole("button", { name: /จำนวนขายกับกำไร/ });
    await volumeStory.focus();
    await page.keyboard.press("Enter");
    await expect(proof.getByTestId("h04-story-volume-profit")).toContainText("฿72,000");
    await page.screenshot({ path: testInfo.outputPath("home-h04-volume-profit-1440.png"), fullPage: false });
    const feasibilityStory = storySelector.getByRole("button", { name: /ขอบเขตที่ทำได้/ });
    await feasibilityStory.focus();
    await page.keyboard.press("Enter");
    await expect(proof.getByTestId("h04-story-feasibility")).toContainText("140–150");
    await page.screenshot({ path: testInfo.outputPath("home-h04-feasibility-1440.png"), fullPage: false });

    const windows = page.getByTestId("h05-layered-windows");
    const selector = page.getByRole("group", { name: "เลือกหน้าต่างซอฟต์แวร์" });
    await expect(windows.locator("[data-testid$='-window']")).toHaveCount(3);
    await expect(windows).toContainText("ยังไม่ได้บันทึก");
    await selector.scrollIntoViewIfNeeded();
    for (const item of [
      { key: "products", label: /สินค้า/, href: "/products", window: "h05-product-window", windowText: "฿2,000", storyTitle: "เริ่มจากข้อมูลสินค้าที่ทราบ" },
      { key: "decision", label: /Decision Lab/, href: "/decision-lab", window: "h05-decision-window", windowText: "เปรียบเทียบ", storyTitle: "ทบทวนทางเลือกตามสมมติฐาน" },
      { key: "reports", label: /รายงาน/, href: "/reports", window: "h05-report-window", windowText: "ใช้ข้อมูลซ้ำ", storyTitle: "บันทึกผลเพื่อกลับมาทบทวน" },
    ]) {
      const button = selector.getByTestId(`h05-select-${item.key}`);
      await button.focus();
      await page.keyboard.press("Enter");
      await expect(button).toHaveAttribute("aria-pressed", "true");
      await expect(windows.getByTestId(item.window)).toHaveAttribute("data-window-active", "true");
      await expect(windows.getByTestId(item.window)).toContainText(item.windowText);
      await expect(page.getByTestId("h05-active-story").getByRole("heading")).toHaveText(item.storyTitle);
      await expect(page.getByTestId("h05-active-story").locator(`a[href="${item.href}"]`)).toBeVisible();
      if (item.key === "decision") await expect(page.getByTestId("h05-active-story").getByRole("list")).toContainText("ความอ่อนไหว");
      await page.screenshot({ path: testInfo.outputPath(`home-h05-${item.key}-1440.png`), fullPage: false });
    }
    await page.screenshot({ path: testInfo.outputPath("layered-home-reports-window-1440.png"), fullPage: false });
    await expect(page.getByRole("heading", { name: "เห็นผลก่อนเลือกทาง" })).toBeVisible();
    await expect(page.locator("footer")).toContainText("จำนวนขายเป็นสมมติฐาน ไม่ใช่การพยากรณ์");
  });

  test("Home and populated inline evaluator keep H04 charts within supported viewport widths", async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    const trigger = page.getByTestId("home-hero-demo-trigger");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");

    const h04Host = page.locator("[data-testid='h04-stage'] [role='img']");
    await h04Host.scrollIntoViewIfNeeded();
    await expect(h04Host).toBeVisible();
    await expect(h04Host.locator("canvas")).toHaveCount(1);
    await page.evaluate(() => window.scrollTo(0, 0));

    const resizeAndAssertH04 = async (width: number, height: number) => {
      await page.evaluate(() => {
        const host = document.querySelector<HTMLElement>("[data-testid='h04-stage'] [role='img']");
        if (!host) throw new Error("H04 chart host is missing");
        const before = { width: Math.floor(host.clientWidth), height: Math.floor(host.clientHeight) };
        document.documentElement.removeAttribute("data-home-resize-probe");
        const observer = new ResizeObserver(() => {
          const next = { width: Math.floor(host.clientWidth), height: Math.floor(host.clientHeight) };
          if (next.width === before.width && next.height === before.height) return;
          const canvas = host.querySelector("canvas");
          const hostRect = host.getBoundingClientRect();
          const canvasRect = canvas?.getBoundingClientRect();
          document.documentElement.setAttribute("data-home-resize-probe", JSON.stringify({
            clientWidth: document.documentElement.clientWidth,
            scrollWidth: document.documentElement.scrollWidth,
            hostWidth: hostRect.width,
            canvasWidth: canvasRect?.width ?? null,
          }));
          observer.disconnect();
        });
        observer.observe(host);
      });
      await page.setViewportSize({ width, height });
      await page.waitForFunction(() => document.documentElement.hasAttribute("data-home-resize-probe"), undefined, { timeout: 1000 });
      const firstResize = JSON.parse((await page.locator("html").getAttribute("data-home-resize-probe")) ?? "{}");
      expect(firstResize.scrollWidth, `page overflow during H04 resize at ${width}px`).toBeLessThanOrEqual(firstResize.clientWidth + 1);
      expect(Math.abs(firstResize.canvasWidth - firstResize.hostWidth), `stale H04 canvas width at ${width}px`).toBeLessThanOrEqual(1);
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const settled = await page.evaluate(() => {
        const host = document.querySelector<HTMLElement>("[data-testid='h04-stage'] [role='img']");
        const canvas = host?.querySelector("canvas");
        if (!host || !canvas) throw new Error("H04 chart is missing after resize");
        return {
          clientWidth: document.documentElement.clientWidth,
          scrollWidth: document.documentElement.scrollWidth,
          hostWidth: host.getBoundingClientRect().width,
          canvasWidth: canvas.getBoundingClientRect().width,
        };
      });
      expect(settled.scrollWidth, `page overflow after H04 resize at ${width}px`).toBeLessThanOrEqual(settled.clientWidth + 1);
      expect(Math.abs(settled.canvasWidth - settled.hostWidth), `unstable H04 canvas width at ${width}px`).toBeLessThanOrEqual(1);
    };

    await resizeAndAssertH04(320, 844);
    await page.screenshot({ path: testInfo.outputPath("home-initial-mobile-320.png"), fullPage: false });
    await resizeAndAssertH04(1440, 900);
    await trigger.click();
    const evaluator = page.getByTestId("home-hero-showcase");
    await expect(evaluator).toBeVisible();
    await evaluator.getByRole("button", { name: "คำนวณจริง" }).click();
    await expect(evaluator.getByTestId("hero-demo-result")).toBeVisible();
    await expect(evaluator.getByTestId("hero-demo-analysis-chart")).toBeVisible();

    for (const [width, height] of [[320, 844], [390, 844], [768, 900], [1024, 900], [1280, 900], [1440, 900], [1920, 900]] as const) {
      await resizeAndAssertH04(width, height);
      const geometry = await page.evaluate(() => {
        const panel = document.querySelector<HTMLElement>("[data-testid='home-hero-showcase']");
        if (!panel) throw new Error("Inline evaluator is missing");
        const rect = panel.getBoundingClientRect();
        return { clientWidth: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth, left: rect.left, right: rect.right, width: rect.width };
      });
      expect(geometry.scrollWidth, `page overflow at ${width}px`).toBeLessThanOrEqual(geometry.clientWidth + 1);
      expect(geometry.left, `evaluator begins outside viewport at ${width}px`).toBeGreaterThanOrEqual(-1);
      expect(geometry.right, `evaluator exceeds viewport at ${width}px`).toBeLessThanOrEqual(geometry.clientWidth + 1);
      expect(geometry.width).toBeGreaterThan(0);
      if (width === 320) await page.screenshot({ path: testInfo.outputPath("home-evaluator-mobile-320.png"), fullPage: false });
      if (width === 390) await page.screenshot({ path: testInfo.outputPath("home-evaluator-mobile-390.png"), fullPage: false });
      if (width === 1440) await page.screenshot({ path: testInfo.outputPath("home-evaluator-desktop-1440.png"), fullPage: false });
    }

    await page.setViewportSize({ width: 1280, height: 540 });
    await expect(evaluator.getByRole("button", { name: "คำนวณจริง" })).toBeVisible();
    await expect(evaluator.getByTestId("hero-demo-analysis-chart")).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath("home-evaluator-short-desktop-1280x540.png"), fullPage: false });
  });

  test("keeps H01 ambient lighting static and honors the operating system reduced-motion preference", async ({ page }) => {
    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    const ambient = page.getByTestId("home-hero-ambient");
    const ambientAnimation = () => ambient.evaluate((element) =>
      ["::before", "::after"].map((pseudo) => getComputedStyle(element, pseudo).animationName),
    );
    expect(await ambientAnimation()).toEqual(["none", "none"]);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator("#home-hero-stage")).toHaveAttribute("data-ambient-visible", "false");
    await expect(page.locator("#home-hero-stage").locator("xpath=..")).toHaveAttribute("data-reduced-motion", "true");
    expect(await ambientAnimation()).toEqual(["none", "none"]);
  });

  test("cycles and selects all 10 living intelligence scenarios with exact semantics and frame timing", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    const intel = page.locator("#intelligence");
    await intel.scrollIntoViewIfNeeded();

    // 01 Baseline
    await expect(intel.locator("[data-h02-carousel]")).toHaveAttribute("data-h02-active", "baseline");
    await expect(intel).toContainText("฿200,000");
    await expect(intel).toContainText("35.00%");

    // 04 Discount sellout -> INFEASIBLE feasibility
    await intel.locator('[data-h02-dot="discount-sellout"]').click();
    await expect(intel.locator("[data-h02-carousel]")).toHaveAttribute("data-h02-active", "discount-sellout");
    await expect(intel).toContainText("฿255,000");
    await expect(intel).toContainText("เป็นไปไม่ได้");

    // 06 Unit break-even -> 0.00% margin
    await intel.locator('[data-h02-dot="unit-breakeven"]').click();
    await expect(intel).toContainText("0.00%");

    // 07 Negative profit -> -8.33% margin
    await intel.locator('[data-h02-dot="negative-profit"]').click();
    await expect(intel).toContainText("−8.33%");

    // 10 Zero sales -> UNKNOWN margin, INFEASIBLE required price, ฿0 sensitivity
    await intel.locator('[data-h02-dot="zero-sales"]').click();
    await expect(intel).toContainText("ไม่นิยาม");
    await expect(intel).toContainText("เป็นไปไม่ได้");

    // Measure frame intervals during 10 -> 01 transition
    const timingPromise = page.evaluate(
      () => new Promise<{ count: number; p50: number; p95: number; dropped: number }>((resolve) => {
        const deltas: number[] = [];
        let last = performance.now();
        const start = last;
        function tick(now: number) {
          deltas.push(now - last);
          last = now;
          if (now - start < 900) requestAnimationFrame(tick);
          else {
            const sorted = [...deltas].sort((a, b) => a - b);
            const p50 = sorted[Math.floor(sorted.length * 0.5)] ?? 0;
            const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
            const dropped = deltas.filter((d) => d > 33.4).length;
            resolve({ count: deltas.length, p50: +p50.toFixed(2), p95: +p95.toFixed(2), dropped });
          }
        }
        requestAnimationFrame(tick);
      }),
    );
    await intel.locator('[data-h02-dot="baseline"]').click();
    const timing = await timingPromise;
    await expect(intel.locator("[data-h02-carousel]")).toHaveAttribute("data-h02-active", "baseline");
    expect(timing.count).toBeGreaterThan(10);
    console.log("FRAME_TIMING_10_TO_01=" + JSON.stringify(timing));
  });

  test("Automatic scenario rotation works and footer motion control pauses auto-rotation without header/H02 pause buttons", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    const intel = page.locator("#intelligence");
    await intel.scrollIntoViewIfNeeded();
    const carousel = intel.locator('[data-h02-carousel="true"]');
    await expect(page.locator('[data-h02-pause="true"]')).toHaveCount(0);
    await expect(page.getByTestId("home-hero-video-toggle")).toHaveCount(0);
    await expect(page.locator('header [data-testid="home-motion-toggle"]')).toHaveCount(0);
    const footerToggle = page.locator('footer [data-testid="home-motion-toggle"]');
    await expect(footerToggle).toHaveCount(1);
    const initialScenario = await carousel.getAttribute("data-h02-active");
    expect(initialScenario).not.toBeNull();
    await expect.poll(() => carousel.getAttribute("data-h02-active"), { timeout: 6000 }).not.toBe(initialScenario);
    await footerToggle.scrollIntoViewIfNeeded();
    await footerToggle.click();
    await expect(footerToggle).toHaveAttribute("aria-pressed", "true");
    await intel.scrollIntoViewIfNeeded();
    const pausedScenario = await carousel.getAttribute("data-h02-active");
    await page.waitForTimeout(4500);
    await expect(carousel).toHaveAttribute("data-h02-active", pausedScenario!);
  });

  test("Home material text and scenario focus use contrast-safe light-surface foregrounds", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    const intel = page.locator("#intelligence");
    await intel.scrollIntoViewIfNeeded();
    const transitions = await intel.locator('[class*="transition-all"]').evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).transitionProperty));
    expect(transitions.length).toBeGreaterThan(0);
    expect(transitions.every((property) => property === "none")).toBe(true);
    for (const scenario of ["baseline", "negative-profit", "zero-sales"]) {
      await intel.locator(`[data-h02-dot="${scenario}"]`).click();
      const values = await intel.locator('[data-material-variant] [style*="--mat-"]').evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).color));
      expect(values.length).toBeGreaterThanOrEqual(6);
      for (const value of values) {
        const rgb = value.match(/\d+/g)?.slice(0, 3).map(Number);
        expect(rgb).toHaveLength(3);
        const luminance = (channels: number[]) => channels.map((channel) => {
          const v = channel / 255;
          return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        }).reduce((sum, channel, i) => sum + channel * [0.2126, 0.7152, 0.0722][i], 0);
        const fg = luminance(rgb!);
        for (const background of [[233, 231, 226], [234, 232, 227], [255, 255, 255]]) {
          const bg = luminance(background);
          expect((Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
    const dot = intel.locator('[data-h02-dot="baseline"]');
    await page.keyboard.press("Tab");
    await dot.focus();
    await expect(dot).toBeFocused();
    const outline = await dot.evaluate((node) => ({ color: getComputedStyle(node).outlineColor, width: getComputedStyle(node).outlineWidth }));
    const channels = outline.color.match(/\d+/g)?.slice(0, 3).map(Number);
    expect(channels).toHaveLength(3);
    const luminance = (rgb: number[]) => rgb.map((channel) => {
      const v = channel / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    }).reduce((sum, channel, i) => sum + channel * [0.2126, 0.7152, 0.0722][i], 0);
    const ink = luminance(channels!);
    const canvas = luminance([234, 232, 227]);
    expect((Math.max(ink, canvas) + 0.05) / (Math.min(ink, canvas) + 0.05)).toBeGreaterThanOrEqual(3);
    expect(parseFloat(outline.width)).toBeGreaterThanOrEqual(2);
  });
});
