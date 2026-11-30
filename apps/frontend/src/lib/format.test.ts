import { describe, expect, it } from "vitest";
import { formatExactPercentagePoints, formatPercentagePoints, formatRatioPercent } from "./format";

describe("displayed percentages", () => {
  it("rounds half up without changing the exact ratio", () => {
    expect(formatRatioPercent({ numerator: "1", denominator: "32" })).toBe("3.13% (1/32)");
    expect(formatRatioPercent({ numerator: "-1", denominator: "32" })).toBe("-3.13% (-1/32)");
  });

  it("keeps exact whole percentages beyond the safe integer limit", () => {
    expect(formatRatioPercent({ numerator: "9007199254740993", denominator: "1" }))
      .toBe("900719925474099300% (9007199254740993/1)");
  });

  it("shows a readable percentage-point value from the exact ratio", () => {
    expect(formatPercentagePoints({ numerator: "-65", denominator: "9" }))
      .toBe("−7.22 จุดเปอร์เซ็นต์");
    expect(formatExactPercentagePoints({ numerator: "-65", denominator: "9" })).toBe("−65/9 pp");
    expect(formatPercentagePoints({ numerator: "1", denominator: "8" }))
      .toBe("0.13 จุดเปอร์เซ็นต์");
    expect(formatPercentagePoints({ numerator: "0", denominator: "1" }))
      .toBe("0 จุดเปอร์เซ็นต์");
  });
});
