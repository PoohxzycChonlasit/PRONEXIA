import { expect, test } from "@playwright/test";

const HOME_URL = "/";

test.describe("Home Hero media lifecycle (PRONEXIA-HOME-MEDIA-001)", () => {
  test("serves local-only media, respects reduced motion, manual pause, offscreen, and navigation cleanup", async ({ page }) => {
    const externalRequests: string[] = [];
    const mediaFailures: string[] = [];
    const pageErrors: string[] = [];

    page.on("request", (req) => {
      const url = req.url();
      if (/^https?:\/\//i.test(url) && !/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//i.test(url)) {
        externalRequests.push(url);
      }
    });
    page.on("response", (res) => {
      if (res.url().includes("/media/home/") && res.status() >= 400) {
        mediaFailures.push(`${res.status()} ${res.url()}`);
      }
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    await page.goto(HOME_URL);

    const mediaLayer = page.getByTestId("home-hero-media-layer");
    const poster = page.getByTestId("home-hero-poster");
    const video = page.getByTestId("home-hero-video");

    await expect(page.getByTestId("home-hero-video-toggle")).toHaveCount(0);
    await expect(page.locator('header [data-testid="home-motion-toggle"]')).toHaveCount(0);
    await expect(page.locator('footer [data-testid="home-motion-toggle"]')).toHaveCount(1);
    await expect(page.locator('[data-h02-pause="true"]')).toHaveCount(0);
    await expect(mediaLayer).toHaveAttribute("aria-hidden", "true");
    await expect(poster).toHaveAttribute("src", "/media/home/hero-studio-poster.webp");
    await expect(video).toHaveAttribute("src", "/media/home/hero-studio.mp4");
    await expect(video).toHaveAttribute("poster", "/media/home/hero-studio-poster.webp");
    await expect(page.getByTestId("h05-workflow-image")).toHaveAttribute("src", "/media/home/workflow-studio.webp");
    await expect(video).toHaveAttribute("preload", "metadata");
    await expect(video).toHaveJSProperty("muted", true);
    await expect(video).toHaveJSProperty("loop", true);
    await expect(video).toHaveJSProperty("playsInline", true);

    // Footer motion control pauses and resumes via keyboard
    const footerToggle = page.locator('footer [data-testid="home-motion-toggle"]');
    await footerToggle.scrollIntoViewIfNeeded();
    await footerToggle.focus();
    await page.keyboard.press("Enter");
    await expect(footerToggle).toHaveAttribute("aria-pressed", "true");
    await expect(video).toHaveJSProperty("paused", true);
    await page.keyboard.press("Enter");
    await expect(footerToggle).toHaveAttribute("aria-pressed", "false");

    // Live OS reduced-motion pauses playback
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(video).toHaveJSProperty("paused", true);
    await expect(page.locator("#home-hero-stage")).toHaveAttribute("data-ambient-visible", "false");

    // Language switch updates Home and persists across all Workspace routes
    await page.locator('[data-hero-lang="en"]').click();
    await expect(page.getByRole("heading", { name: "Model pricing before you commit" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: "Model pricing before you commit" })).toBeVisible();

    // Navigation cleanup + Workspace EN localization across routes
    await page.getByRole("link", { name: /Decision Lab/i }).first().click();
    await expect(page).toHaveURL(/\/decision-lab/);
    await expect(page.getByTestId("home-hero-video")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Decision Lab & Scenario Modeling" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Financial Analysis" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Comparison" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Feasibility" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Inverse Pricing" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sensitivity" })).toBeVisible();

    await page.goto("/products");
    await expect(page.getByRole("heading", { name: "Product Catalog" })).toBeVisible();
    await page.goto("/reports");
    await expect(page.getByRole("heading", { name: "Saved Reports", level: 1 })).toBeVisible();
    await page.goto("/design-system");
    await expect(page.getByRole("navigation", { name: "15 Design System categories" })).toBeVisible();

    await page.locator('[data-workspace-lang="th"]').click();
    await page.goto("/decision-lab");
    await expect(page.getByRole("heading", { name: "วิเคราะห์และจำลองทางเลือก" })).toBeVisible();

    expect(externalRequests).toEqual([]);
    expect(mediaFailures).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("falls back to poster on video failure and CSS placeholder on poster and workflow image failure", async ({ page }) => {
    await page.route("**/media/home/hero-studio.mp4", (route) => route.fulfill({ status: 404, body: "" }));
    await page.goto(HOME_URL);

    await expect(page.getByTestId("home-hero-media-layer")).toHaveAttribute("data-hero-media-state", "poster");
    await expect(page.getByTestId("home-hero-video")).toHaveCount(0);
    await expect(page.getByTestId("home-hero-poster")).toBeVisible();

    await page.route("**/media/home/hero-studio-poster.webp", (route) => route.fulfill({ status: 404, body: "" }));
    await page.route("**/media/home/workflow-studio.webp", (route) => route.fulfill({ status: 404, body: "" }));
    await page.reload();

    await expect(page.getByTestId("home-hero-media-layer")).toHaveAttribute("data-hero-media-state", "css-fallback");
    await expect(page.getByTestId("home-hero-video")).toHaveCount(0);
    await expect(page.getByTestId("home-hero-poster")).toHaveCount(0);
    await expect(page.locator("#home-hero-title")).toBeVisible();
    await page.locator("#product-journey").scrollIntoViewIfNeeded();
    await expect(page.locator('#h05-layered-windows > div')).toHaveAttribute("data-workflow-media-state", "css-fallback");
  });
});
