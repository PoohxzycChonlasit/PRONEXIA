import { describe, expect, it } from "vitest";
import { ceilDiv, discountPrice, floorDiv, ratio } from "./integer.js";

describe("exact integer helpers", () => {
  it.each([
    [7n, 3n, 2n],
    [-7n, 3n, -3n],
    [7n, -3n, -3n],
    [-7n, -3n, 2n],
    [6n, 3n, 2n],
  ])("uses mathematical floor for %s / %s", (a, b, expected) => {
    expect(floorDiv(a, b)).toBe(expected);
  });

  it.each([
    [7n, 3n, 3n],
    [-7n, 3n, -2n],
    [7n, -3n, -2n],
    [-7n, -3n, 3n],
  ])("uses mathematical ceiling for %s / %s", (a, b, expected) => {
    expect(ceilDiv(a, b)).toBe(expected);
  });

  it("normalizes exact ratios and rounds discount prices half-up per unit", () => {
    expect(ratio(-26n, 360n)).toEqual({ numerator: "-13", denominator: "180" });
    expect(ratio(0n, 0n)).toBeNull();
    expect(discountPrice(105n, 5_000)).toBe(53n);
  });
});
