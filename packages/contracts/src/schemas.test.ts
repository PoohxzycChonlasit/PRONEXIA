import { describe, expect, it } from "vitest";
import { EvaluationInputSchema, NonNegativeMoneySchema, RatioSchema } from "./schemas.js";

describe("shared wire contracts", () => {
  it("accepts exact zero and rejects malformed or unsafe money strings", () => {
    expect(NonNegativeMoneySchema.safeParse("0").success).toBe(true);
    expect(NonNegativeMoneySchema.safeParse("9007199254740993").success).toBe(true);
    expect(NonNegativeMoneySchema.safeParse("1.01").success).toBe(false);
    expect(NonNegativeMoneySchema.safeParse("01").success).toBe(false);
    expect(NonNegativeMoneySchema.safeParse("-1").success).toBe(false);
  });

  it("requires exact ratios to use a reduced, positive denominator", () => {
    expect(RatioSchema.safeParse({ numerator: "5", denominator: "18" }).success).toBe(true);
    expect(RatioSchema.safeParse({ numerator: "10", denominator: "36" }).success).toBe(false);
    expect(RatioSchema.safeParse({ numerator: "1", denominator: "0" }).success).toBe(false);
  });

  it("rejects undeclared properties on business inputs", () => {
    const input = {
      analysisType: "ANALYSIS",
      context: {
        currency: "THB",
        taxBasis: "EX_VAT",
        horizonDays: 30,
        productLabel: null,
        source: "MANUAL",
        quantityEvidence: "ASSUMPTION",
      },
      unitPriceSatang: "20000",
      unitCostSatang: "13000",
      salesQuantity: 1,
      availableStock: null,
      unexpected: true,
    };
    expect(EvaluationInputSchema.safeParse(input).success).toBe(false);
  });
});
