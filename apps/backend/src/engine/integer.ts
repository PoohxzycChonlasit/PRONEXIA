type ExactRatio = { numerator: string; denominator: string };

export function abs(value: bigint): bigint {
  return value < 0n ? -value : value;
}

export function gcd(left: bigint, right: bigint): bigint {
  let a = abs(left);
  let b = abs(right);
  while (b !== 0n) [a, b] = [b, a % b];
  return a === 0n ? 1n : a;
}

export function ratio(numerator: bigint, denominator: bigint): ExactRatio | null {
  if (denominator === 0n) return null;
  let n = numerator;
  let d = denominator;
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const divisor = gcd(n, d);
  return { numerator: (n / divisor).toString(), denominator: (d / divisor).toString() };
}

export function addRatios(left: ExactRatio | null, right: ExactRatio | null): ExactRatio | null {
  if (!left || !right) return null;
  return ratio(
    BigInt(left.numerator) * BigInt(right.denominator) + BigInt(right.numerator) * BigInt(left.denominator),
    BigInt(left.denominator) * BigInt(right.denominator),
  );
}

export function subtractRatios(left: ExactRatio | null, right: ExactRatio | null): ExactRatio | null {
  if (!left || !right) return null;
  return ratio(
    BigInt(left.numerator) * BigInt(right.denominator) - BigInt(right.numerator) * BigInt(left.denominator),
    BigInt(left.denominator) * BigInt(right.denominator),
  );
}

export function floorDiv(numerator: bigint, denominator: bigint): bigint {
  if (denominator === 0n) throw new RangeError("Division by zero");
  let quotient = numerator / denominator;
  const remainder = numerator % denominator;
  if (remainder !== 0n && ((numerator < 0n) !== (denominator < 0n))) quotient -= 1n;
  return quotient;
}

export function ceilDiv(numerator: bigint, denominator: bigint): bigint {
  return -floorDiv(-numerator, denominator);
}

export function discountPrice(priceSatang: bigint, basisPoints: number): bigint {
  if (priceSatang < 0n || !Number.isInteger(basisPoints) || basisPoints < 0 || basisPoints > 10_000) {
    throw new RangeError("Invalid discount input");
  }
  return (priceSatang * BigInt(10_000 - basisPoints) + 5_000n) / 10_000n;
}

export type { ExactRatio };
