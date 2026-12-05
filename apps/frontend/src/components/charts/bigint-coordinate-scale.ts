/**
 * Convert exact BigInt values to finite coordinates for chart geometry.
 * Callers must include every plotted value when creating the scale. Exact
 * amounts remain in the owning text readout and tooltip.
 */
export interface BigIntCoordinateScale {
  exponent: number;
  toCoordinate(value: bigint): number;
  axisName(unit: string): string;
}

export function createBigIntCoordinateScale(
  values: readonly bigint[],
  decimalPlaces: 0 | 2 = 0,
): BigIntCoordinateScale {
  const largestDigits = values.reduce((largest, value) => {
    const digits = (value < 0n ? -value : value).toString().length;
    return Math.max(largest, digits);
  }, 1);
  const exponent = Math.max(0, largestDigits - 307);
  const scaleFactor = 10n ** BigInt(exponent);
  const decimalFactor = 10 ** decimalPlaces;

  return {
    exponent,
    toCoordinate(value) {
      return Number(value / scaleFactor) / decimalFactor;
    },
    axisName(unit) {
      return exponent === 0 ? unit : `${unit} (× 10^${exponent})`;
    },
  };
}
