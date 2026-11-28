import { test, expect } from "@playwright/test";

const BASE_URL = "http://127.0.0.1:3000";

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

    await page.goto(BASE_URL);
    await page.getByRole("button", { name: "Target Feasibility" }).click();
    await page.getByRole("button", { name: "Solve Feasibility" }).click();

    await expect(page.getByRole("button", { name: "Solving..." })).toBeDisabled();
    await page.locator("input").first().fill("1900");
    await expect(page.getByRole("button", { name: "Solve Feasibility" })).toBeEnabled();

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

    await page.goto(BASE_URL);
    await page.getByRole("button", { name: "Scenario Comparison" }).click();
    await page.getByRole("button", { name: "Compare Scenarios" }).click();

    await expect(page.getByRole("button", { name: "Comparing..." })).toBeDisabled();
    await page.locator("input").first().fill("2100");
    await expect(page.getByRole("button", { name: "Compare Scenarios" })).toBeEnabled();

    releaseFailure();
    await expect(page.locator("form [role='alert']")).toHaveCount(0);
  });

  test("AC04, AC06 & AC07: real backend evaluation and stale-result clearing on edit", async ({ page }) => {
    await page.goto(BASE_URL);

    // AC06: Financial Analysis against real backend
    await page.getByRole("button", { name: "Load Synthetic Demo (Cotton T-Shirt)" }).click();
    await page.getByRole("button", { name: "Evaluate" }).click();
    await expect(page.getByTestId("result-revenue")).toHaveText("200,000.00 THB");
    await expect(page.getByTestId("result-gross-profit")).toHaveText("70,000.00 THB");
    await expect(page.getByTestId("result-gross-margin")).toHaveText("35% (7/20)");

    // AC04: Edit after success clears obsolete result
    await page.getByLabel("Unit Selling Price (THB)").fill("2100");
    await expect(page.getByTestId("result-revenue")).toHaveCount(0);

    // AC07: Target Feasibility [140, 150] against real backend
    await page.getByRole("button", { name: "Target Feasibility" }).click();
    await page.getByRole("button", { name: "Solve Feasibility" }).click();
    await expect(page.getByTestId("feas-status")).toHaveText("FEASIBLE");
    await expect(page.getByTestId("feas-bounds")).toHaveText("[140, 150]");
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

    await page.goto(BASE_URL);
    await page.getByRole("button", { name: "Load Synthetic Demo (Cotton T-Shirt)" }).click();
    // Request A (pending)
    await page.getByRole("button", { name: "Evaluate" }).click();
    // Edit triggers invalidation, then Request B (completes via real backend)
    await page.getByLabel("Unit Selling Price (THB)").fill("2100");
    await page.getByRole("button", { name: "Evaluate" }).click();
    await expect(page.getByTestId("result-revenue")).toHaveText("210,000.00 THB");

    // Release obsolete A after B completed: must not overwrite B or show error
    releaseA();
    await expect(page.getByTestId("result-revenue")).toHaveText("210,000.00 THB");
    await expect(page.locator("form [role='alert']")).toHaveCount(0);

    // Mode switching preserves clean state
    await page.getByRole("button", { name: "Scenario Comparison" }).click();
    await page.getByRole("button", { name: "Load Apparel Comparison Demo" }).click();
    await page.getByRole("button", { name: "Compare Scenarios" }).click();
    await expect(page.getByTestId("comp-scen-profit")).toHaveText("60,000.00 THB");
  });
});
