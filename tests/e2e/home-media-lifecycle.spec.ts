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
    const toggle = page.getByTestId("home-hero-video-toggle");

    await expect(mediaLayer).toHaveAttribute("aria-hidden", "true");
    await expect(poster).toHaveAttribute("src", "/media/home/hero-refraction-poster.webp");
    await expect(video).toHaveAttribute("src", "/media/home/hero-refraction.mp4");
    await expect(video).toHaveAttribute("poster", "/media/home/hero-refraction-poster.webp");
    await expect(video).toHaveAttribute("preload", "metadata");
    await expect(video).toHaveJSProperty("muted", true);
    await expect(video).toHaveJSProperty("loop", true);
    await expect(video).toHaveJSProperty("playsInline", true);

    // Manual pause persists across offscreen scroll and return
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(video).toHaveJSProperty("paused", true);

    await page.locator("#product-journey").scrollIntoViewIfNeeded();
    await page.locator("#home-hero-stage").scrollIntoViewIfNeeded();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(video).toHaveJSProperty("paused", true);

    // Live OS reduced-motion pauses playback
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(video).toHaveJSProperty("paused", true);
    await expect(page.locator("#home-hero-stage")).toHaveAttribute("data-ambient-visible", "false");

    // Navigation cleanup
    await page.getByRole("link", { name: /Decision Lab/i }).first().click();
    await expect(page).toHaveURL(/\/decision-lab/);
    await expect(page.getByTestId("home-hero-video")).toHaveCount(0);

    expect(externalRequests).toEqual([]);
    expect(mediaFailures).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("falls back to poster on video failure and CSS placeholder on poster failure", async ({ page }) => {
    await page.route("**/media/home/hero-refraction.mp4", (route) => route.fulfill({ status: 404, body: "" }));
    await page.goto(HOME_URL);

    await expect(page.getByTestId("home-hero-media-layer")).toHaveAttribute("data-hero-media-state", "poster");
    await expect(page.getByTestId("home-hero-video")).toHaveCount(0);
    await expect(page.getByTestId("home-hero-poster")).toBeVisible();
    await expect(page.getByTestId("home-hero-video-toggle")).toHaveCount(0);

    await page.route("**/media/home/hero-refraction-poster.webp", (route) => route.fulfill({ status: 404, body: "" }));
    await page.reload();

    await expect(page.getByTestId("home-hero-media-layer")).toHaveAttribute("data-hero-media-state", "css-fallback");
    await expect(page.getByTestId("home-hero-video")).toHaveCount(0);
    await expect(page.getByTestId("home-hero-poster")).toHaveCount(0);
    await expect(page.locator("#home-hero-title")).toBeVisible();
  });
});
