export function parseThbToSatangString(raw: string): string | null {
  const trimmed = raw.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return null;
  }
  const [whole, frac = ""] = trimmed.split(".");
  const satang = BigInt(whole) * 100n + BigInt(frac.padEnd(2, "0"));
  return satang.toString();
}

export function parseSignedThbToSatangString(raw: string): string | null {
  const trimmed = raw.trim();
  if (!/^-?\d+(\.\d{1,2})?$/.test(trimmed)) {
    return null;
  }
  const negative = trimmed.startsWith("-");
  const unsigned = negative ? trimmed.slice(1) : trimmed;
  const [whole, frac = ""] = unsigned.split(".");
  const satang = BigInt(whole) * 100n + BigInt(frac.padEnd(2, "0"));
  return (negative ? -satang : satang).toString();
}

export function formatSatangToThb(satangStr: string): string {
  const value = BigInt(satangStr);
  const negative = value < 0n;
  const absVal = negative ? -value : value;
  const whole = absVal / 100n;
  const frac = (absVal % 100n).toString().padStart(2, "0");
  const wholeFormatted = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${negative ? "-" : ""}${wholeFormatted}.${frac} THB`;
}

export function formatRatioPercent(ratio: { numerator: string; denominator: string }): string {
  const num = Number(ratio.numerator);
  const den = Number(ratio.denominator);
  if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) {
    return `${ratio.numerator}/${ratio.denominator}`;
  }
  const pct = ((num / den) * 100).toFixed(2).replace(/\.00$/, "");
  return `${pct}% (${ratio.numerator}/${ratio.denominator})`;
}
