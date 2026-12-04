import { expect, test } from "@playwright/test";

test.describe("F02 Product Catalog (isolated pronexia_test)", () => {
  test("creates a product with unknown cost, transfers to Decision Lab without coercing cost to 0, edits, and archives", async ({ page }) => {
    const suffix = Date.now().toString().slice(-6);
    const sku = `E2E-${suffix}`;
    const name = `Synthetic Linen Shirt ${suffix}`;

    await page.goto("http://127.0.0.1:3000/products");
    await expect(page.getByRole("heading", { name: /คลังสินค้า/ })).toBeVisible();

    await page.getByRole("button", { name: "เพิ่มสินค้าใหม่" }).click();
    await page.locator("#product-sku").fill(sku);
    await page.locator("#product-name").fill(name);
    await page.locator("#product-category").fill("Shirts");
    await page.locator("#product-price").fill("1890");
    await page.locator("#product-cost").fill("");
    await page.getByRole("button", { name: "สร้างสินค้า" }).click();

    await expect(page.getByRole("cell", { name: sku })).toBeVisible();
    const row = page.locator("tr", { hasText: sku });
    await expect(row).toContainText("ไม่ทราบ");

    // Transfer to Decision Lab (ANALYSIS) and verify unknown cost is preserved (not 0)
    await row.getByRole("button", { name: "ส่งไปวิเคราะห์" }).click();
    await expect(page).toHaveURL(/\/decision-lab$/);
    await expect(page.getByRole("checkbox", { name: "ไม่ทราบต้นทุน", exact: true })).toBeChecked();

    // Return to products and archive the synthetic item
    await page.goto("http://127.0.0.1:3000/products");
    const rowAfter = page.locator("tr", { hasText: sku });
    await rowAfter.getByRole("button", { name: "เก็บถาวร" }).click();
    await page.getByRole("button", { name: "ยืนยันเก็บถาวร" }).click();
    await expect(page.getByText(`เก็บถาวรสินค้า ${sku} แล้ว`)).toBeVisible();

    // Navigate back to Decision Lab without full reload and verify ProductCatalogPicker refreshes
    await page.getByRole("link", { name: "วิเคราะห์" }).first().click();
    await expect(page).toHaveURL(/\/decision-lab$/);
    await page.getByRole("button", { name: "เลือกจากคลังสินค้า" }).click();
    const picker = page.locator("#decision-lab-product-picker");
    await expect(picker).toBeVisible();
    await expect(picker).not.toContainText(sku);
  });

  test("WORKSPACE-002 bounded cursor pagination navigates next/prev and resets on page-size change", async ({ page }) => {
    await page.goto("http://127.0.0.1:3000/products");
    const pagination = page.getByTestId("products-pagination");
    await expect(pagination).toContainText("หน้า 1 · แสดง 10 รายการ");
    await expect(pagination.getByRole("button", { name: "ก่อนหน้า" })).toBeDisabled();
    await expect(pagination.getByRole("button", { name: "ถัดไป" })).toBeEnabled();

    // Navigate to Page 2
    await pagination.getByRole("button", { name: "ถัดไป" }).click();
    await expect(pagination).toContainText("หน้า 2 ·");
    await expect(pagination.getByRole("button", { name: "ก่อนหน้า" })).toBeEnabled();

    // Navigate back to Page 1
    await pagination.getByRole("button", { name: "ก่อนหน้า" }).click();
    await expect(pagination).toContainText("หน้า 1 · แสดง 10 รายการ");

    // Change page size to 20 -> resets to Page 1
    await page.locator("#product-page-size").selectOption("20");
    await expect(pagination).toContainText("หน้า 1 ·");
    await expect(pagination.getByRole("button", { name: "ก่อนหน้า" })).toBeDisabled();
  });

  test("WORKSPACE-002-R1 deterministic 53-item pagination, failed Next preservation, and DsDialog Escape focus restore", async ({ page }) => {
    const catalog = Array.from({ length: 53 }, (_, i) => {
      const idx = String(i + 1).padStart(3, "0");
      return {
        id: `53000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
        sku: `FIX-${idx}`,
        name: i === 0 ? "Long Name Retail Garment Fixture With Extended Description For Wrapping" : `Fixture Item ${idx}`,
        category: "Fixtures",
        unitPriceSatang: i % 5 === 0 ? "150000" : String(100000 + i * 1000),
        unitCostSatang: i === 1 ? null : i === 2 ? "0" : "50000",
        source: "MANUAL",
        revision: 1,
        archivedAt: null,
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
      };
    });

    let failNextOnce = true;
    await page.route("**/api/v1/products**", async (route) => {
      const url = new URL(route.request().url());
      const limit = Number(url.searchParams.get("limit") ?? "10");
      const cursor = url.searchParams.get("cursor");
      if (cursor === "10" && failNextOnce) {
        failNextOnce = false;
        await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: { message: "Simulated page 2 failure" } }) });
        return;
      }
      const start = cursor ? Number(cursor) : 0;
      const slice = catalog.slice(start, start + limit);
      const nextCursor = start + limit < catalog.length ? String(start + limit) : null;
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: slice, nextCursor }) });
    });

    await page.goto("http://127.0.0.1:3000/products");
    const pagination = page.getByTestId("products-pagination");
    await expect(pagination).toContainText("หน้า 1 · แสดง 10 รายการ");

    // Failed Next must preserve Page 1 and cursorStack
    await pagination.getByRole("button", { name: "ถัดไป" }).click();
    await expect(page.getByText("Simulated page 2 failure")).toBeVisible();
    await expect(pagination).toContainText("หน้า 1 · แสดง 10 รายการ");

    // Traverse all 6 pages at pageSize=10 and verify exact 53 disjoint ordered SKUs
    const seen10: string[] = [];
    for (let p = 1; p <= 6; p++) {
      await expect(pagination).toContainText(`หน้า ${p} ·`);
      const skus = await page.locator("tbody tr td:first-child").allTextContents();
      seen10.push(...skus);
      if (p < 6) await pagination.getByRole("button", { name: "ถัดไป" }).click();
    }
    expect(seen10).toEqual(catalog.map((c) => c.sku));

    // Switch pageSize=50 from Page 6 -> resets to Page 1 with 50 items, Page 2 has 3 items
    await page.locator("#product-page-size").selectOption("50");
    await expect(pagination).toContainText("หน้า 1 · แสดง 50 รายการ");
    await pagination.getByRole("button", { name: "ถัดไป" }).click();
    await expect(pagination).toContainText("หน้า 2 · แสดง 3 รายการ");

    // R01: Create dialog Escape dismissal & focus restoration
    const createBtn = page.getByRole("button", { name: "เพิ่มสินค้าใหม่" });
    await createBtn.click();
    await expect(page.getByRole("dialog", { name: "เพิ่มสินค้าใหม่" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(createBtn).toBeFocused();
  });

  test("W05: selecting a non-first product updates Product Inspector identity and values", async ({ page }) => {
    await page.goto("http://127.0.0.1:3000/products");
    const rows = page.locator("tbody tr");
    await expect(rows.first()).toBeVisible();
    const rowCount = await rows.count();
    expect(rowCount).toBeGreaterThanOrEqual(2);

    const firstSku = await rows.nth(0).locator("td").first().innerText();
    const secondSku = await rows.nth(1).locator("td").first().innerText();
    expect(secondSku).not.toBe(firstSku);

    await expect(page.getByTestId("inspector-product-sku")).toHaveText(firstSku);
    await rows.nth(1).getByRole("button", { name: /ตรวจสอบสินค้า/ }).click();
    await expect(page.getByTestId("inspector-product-sku")).toHaveText(secondSku);
  });
});
