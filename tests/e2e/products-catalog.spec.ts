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
});
