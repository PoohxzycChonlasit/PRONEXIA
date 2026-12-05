import { expect, test } from "@playwright/test";
import { installApprovedOriginForwarding } from "./approved-origin";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? process.env.APP_ORIGIN ?? "http://127.0.0.1:3000";
test.beforeEach(async ({ page }) => installApprovedOriginForwarding(page));

test("an unavailable initial catalog read stays distinct from a successful empty catalog", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let reads = 0;
  await page.route("**/api/v1/products**", async (route) => {
    if (route.request().method() !== "GET") return route.continue();

    reads += 1;
    if (reads === 1) {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: { message: "Simulated catalog outage" } }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [], nextCursor: null }),
    });
  });

  await page.goto(`${BASE_URL}/products`);
  await expect(page.getByTestId("products-load-error")).toContainText("Simulated catalog outage");
  await expect(page.getByTestId("products-load-error")).toContainText("โหลดรายการสินค้าไม่สำเร็จ");
  await expect(page.getByTestId("products-load-error-detail")).toContainText("Simulated catalog outage");
  await expect(page.getByText("ไม่พบรายการสินค้าที่ตรงกับเงื่อนไข")).toHaveCount(0);
  await expect(page.getByTestId("inspector-product-sku")).toHaveCount(0);
  await expect(page.getByTestId("product-inspector")).toContainText("โหลดคลังสินค้าไม่สำเร็จ");

  const retryButton = page.getByRole("button", { name: "ลองโหลดรายการสินค้าอีกครั้ง" });
  expect((await retryButton.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await retryButton.click();
  await expect(page.getByText("ไม่พบรายการสินค้าที่ตรงกับเงื่อนไข")).toBeVisible();
  await expect(page.getByTestId("products-load-error")).toHaveCount(0);
  await expect(page.getByTestId("product-inspector")).toContainText("ยังไม่มีสินค้าที่ตรงเงื่อนไขในหน้านี้");
  expect(reads).toBe(2);
});

test("holds an accessible catalog skeleton until the successful empty response resolves", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });

  let releaseResponse = () => {};
  let markRequestStarted = () => {};
  const responseRelease = new Promise<void>((resolve) => {
    releaseResponse = resolve;
  });
  const requestStarted = new Promise<void>((resolve) => {
    markRequestStarted = resolve;
  });

  await page.route("**/api/v1/products**", async (route) => {
    if (route.request().method() !== "GET") return route.continue();

    markRequestStarted();
    await responseRelease;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [], nextCursor: null }),
    });
  });

  const loadingState = page.getByTestId("products-loading-state");
  const listRegion = page.getByTestId("products-list-region");
  const emptyState = page.getByText("ไม่พบรายการสินค้าที่ตรงกับเงื่อนไข");

  try {
    await page.goto(`${BASE_URL}/products`);
    await requestStarted;
    await expect(loadingState).toBeVisible();
    await expect(listRegion).toHaveAttribute("aria-busy", "true");
    await expect(loadingState.locator(".animate-pulse").first()).toHaveCSS("animation-name", "none");
    await expect(emptyState).toHaveCount(0);
    await expect(page.locator("tbody tr")).toHaveCount(0);
    await expect(page.getByTestId("inspector-product-sku")).toHaveCount(0);
  } finally {
    releaseResponse();
  }

  await expect(emptyState).toBeVisible();
  await expect(loadingState).toHaveCount(0);
  await expect(listRegion).toHaveAttribute("aria-busy", "false");
});

test("a failed refresh keeps the last catalog page visible and retries the same query", async ({ page }) => {
  const statuses: string[] = [];
  await page.route("**/api/v1/products**", async (route) => {
    if (route.request().method() !== "GET") return route.continue();

    const status = new URL(route.request().url()).searchParams.get("status") ?? "";
    statuses.push(status);
    if (statuses.length === 2) {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: { message: "Simulated refresh failure" } }),
      });
      return;
    }

    const items = statuses.length === 1 ? [CATALOG_PRODUCT] : [];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items, nextCursor: null }),
    });
  });

  await page.goto(`${BASE_URL}/products`);
  await expect(page.getByTestId("inspector-product-sku")).toHaveText(CATALOG_PRODUCT.sku);

  await page.locator("#product-status-filter").selectOption("ARCHIVED");
  await expect(page.getByTestId("products-load-error")).toContainText("Simulated refresh failure");
  await expect(page.getByTestId("products-load-error")).toContainText("โหลดรายการสินค้าไม่สำเร็จ");
  await expect(page.getByTestId("products-load-error-detail")).toContainText("Simulated refresh failure");
  await expect(page.getByTestId("products-load-error")).toContainText("รายการจากการโหลดครั้งก่อน");
  await expect(page.locator("tbody tr")).toContainText(CATALOG_PRODUCT.sku);
  await expect(page.getByTestId("products-inspector-refresh-warning")).toBeVisible();
  await expect(page.getByTestId("inspector-product-sku")).toHaveText(CATALOG_PRODUCT.sku);

  await page.getByRole("button", { name: "ลองโหลดรายการสินค้าอีกครั้ง" }).click();
  await expect(page.getByText("ไม่พบรายการสินค้าที่ตรงกับเงื่อนไข")).toBeVisible();
  await expect(page.getByTestId("inspector-product-sku")).toHaveCount(0);
  expect(statuses).toEqual(["ACTIVE", "ARCHIVED", "ARCHIVED"]);
});

test("a failed next-page request preserves pagination and retries the same cursor", async ({ page }) => {
  const cursors: Array<string | null> = [];
  const secondProduct = {
    ...CATALOG_PRODUCT,
    id: "53000000-0000-4000-8000-000000000002",
    sku: "FIX-002",
    name: "Fixture Product Two",
  };

  await page.route("**/api/v1/products**", async (route) => {
    if (route.request().method() !== "GET") return route.continue();

    const cursor = new URL(route.request().url()).searchParams.get("cursor");
    cursors.push(cursor);
    if (!cursor) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [CATALOG_PRODUCT], nextCursor: "cursor-2" }),
      });
      return;
    }

    if (cursors.filter((value) => value === "cursor-2").length === 1) {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: { message: "Simulated page-two failure" } }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [secondProduct], nextCursor: null }),
    });
  });

  await page.goto(`${BASE_URL}/products`);
  const pagination = page.getByTestId("products-pagination");
  await expect(pagination).toContainText("หน้า 1 · แสดง 1 รายการ");

  await pagination.getByRole("button", { name: "ถัดไป" }).click();
  await expect(page.getByTestId("products-load-error")).toContainText("Simulated page-two failure");
  await expect(pagination).toContainText("หน้า 1 · แสดง 1 รายการ");
  await expect(page.locator("tbody tr")).toContainText(CATALOG_PRODUCT.sku);

  await page.getByRole("button", { name: "ลองโหลดรายการสินค้าอีกครั้ง" }).click();
  await expect(pagination).toContainText("หน้า 2 · แสดง 1 รายการ");
  await expect(page.locator("tbody tr")).toContainText(secondProduct.sku);
  await expect(page.getByTestId("inspector-product-sku")).toHaveText(secondProduct.sku);
  expect(cursors).toEqual([null, "cursor-2", "cursor-2"]);
});

test("mobile product actions meet 44px targets without widening the page; desktop stays compact", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.route("**/api/v1/products**", async (route) => {
    if (route.request().method() !== "GET") return route.continue();
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [CATALOG_PRODUCT], nextCursor: null }),
    });
  });

  await page.goto(`${BASE_URL}/products`);
  await expect(page.getByTestId("inspector-product-sku")).toHaveText(CATALOG_PRODUCT.sku);

  const list = page.getByTestId("products-list-region");
  const inspector = page.getByTestId("product-inspector");
  const mobileTargets = [
    list.getByRole("button", { name: `ตรวจสอบสินค้า ${CATALOG_PRODUCT.name}`, exact: true }),
    list.getByRole("button", { name: "ส่งไปวิเคราะห์", exact: true }),
    list.getByRole("button", { name: "แก้ไข", exact: true }),
    list.getByRole("button", { name: "เก็บถาวร", exact: true }),
    inspector.getByLabel(`เลือกโหมดสำหรับ ${CATALOG_PRODUCT.sku}`),
    inspector.getByRole("button", { name: "ส่งไปวิเคราะห์ใน Decision Lab", exact: true }),
    inspector.getByRole("button", { name: "แก้ไขสินค้านี้", exact: true }),
    inspector.getByRole("button", { name: "เก็บถาวร", exact: true }),
    page.getByRole("button", { name: "เพิ่มสินค้าใหม่", exact: true }),
    page.getByRole("button", { name: "Catalog Analytics (หน้าปัจจุบัน)", exact: true }),
    page.locator("#product-search"),
    page.locator("#product-status-filter"),
    page.locator("#product-sort"),
    page.locator("#product-page-size"),
    page.getByTestId("products-pagination").getByRole("button", { name: "ก่อนหน้า" }),
    page.getByTestId("products-pagination").getByRole("button", { name: "ถัดไป" }),
  ];

  for (const target of mobileTargets) {
    const box = await target.boundingBox();
    expect(box?.height, `Expected a 44px mobile target: ${await target.getAttribute("aria-label") ?? "Products control"}`).toBeGreaterThanOrEqual(44);
  }

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.setViewportSize({ width: 1024, height: 768 });
  const desktopAction = page.locator("tbody").getByRole("button", { name: "ส่งไปวิเคราะห์", exact: true });
  const desktopActionBox = await desktopAction.boundingBox();
  expect(desktopActionBox?.height).toBeLessThan(44);
});

const CATALOG_PRODUCT = {
  id: "53000000-0000-4000-8000-000000000001",
  sku: "FIX-001",
  name: "Fixture Product One",
  category: "Fixtures",
  unitPriceSatang: "150000",
  unitCostSatang: "50000",
  source: "MANUAL",
  revision: 1,
  archivedAt: null,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
};
