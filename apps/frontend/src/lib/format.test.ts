import { describe, expect, it } from "vitest";
import { formatRatioPercent } from "./format";

describe("displayed percentages", () => {
  it("rounds half up without changing the exact ratio", () => {
    expect(formatRatioPercent({ numerator: "1", denominator: "32" })).toBe("3.13% (1/32)");
    expect(formatRatioPercent({ numerator: "-1", denominator: "32" })).toBe("-3.13% (-1/32)");
  });

  it("keeps exact whole percentages beyond the safe integer limit", () => {
    expect(formatRatioPercent({ numerator: "9007199254740993", denominator: "1" }))
      .toBe("900719925474099300% (9007199254740993/1)");
  });
});