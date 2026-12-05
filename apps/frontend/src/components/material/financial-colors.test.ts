import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { HOME_FINANCIAL_COLORS } from "./financial-colors";

describe("approved shared financial colors", () => {
  it("keeps exact chart marks aligned with shared theme tokens", () => {
    const materialCss = readFileSync(new URL("./material.tokens.css", import.meta.url), "utf8");
    const approved = {
      revenue: "#1fb8f9",
      cost: "#f9851f",
      profit: "#22c55e",
      inventory: "#7127f1",
      negative: "#f42547",
    } as const;
    for (const [name, value] of Object.entries(approved)) {
      expect(HOME_FINANCIAL_COLORS[name as keyof typeof approved].toLowerCase()).toBe(value);
      expect(materialCss.toLowerCase()).toContain(`--mat-${name}: var(--px-${name});`);
    }
    expect(HOME_FINANCIAL_COLORS.brand).toBe("#2E5C47");
  });
});
