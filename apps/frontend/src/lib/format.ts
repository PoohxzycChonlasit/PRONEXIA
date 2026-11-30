import type { EvaluationResult } from "@pronexia/contracts";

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

export function formatSatangInput(satangStr: string): string {
  const value = BigInt(satangStr);
  const whole = value / 100n;
  const fraction = (value % 100n).toString().padStart(2, "0");
  return fraction === "00" ? whole.toString() : `${whole}.${fraction}`;
}

export function formatSignedSatangInput(satangStr: string): string {
  const value = BigInt(satangStr);
  const negative = value < 0n;
  const absolute = negative ? -value : value;
  const formatted = formatSatangInput(absolute.toString());
  return `${negative ? "-" : ""}${formatted}`;
}

export function formatRatioPercent(ratio: { numerator: string; denominator: string }): string {
  const numerator = BigInt(ratio.numerator);
  const denominator = BigInt(ratio.denominator);
  const absolute = numerator < 0n ? -numerator : numerator;
  const scaled = (2n * absolute * 10000n + denominator) / (2n * denominator);
  const fraction = (scaled % 100n).toString().padStart(2, "0");
  const sign = numerator < 0n && scaled !== 0n ? "-" : "";
  const percentage = fraction === "00" ? (scaled / 100n).toString() : `${scaled / 100n}.${fraction}`;
  return `${sign}${percentage}% (${ratio.numerator}/${ratio.denominator})`;
}

export function formatPercentagePoints(ratio: { numerator: string; denominator: string }): string {
  const rawNumerator = BigInt(ratio.numerator);
  const rawDenominator = BigInt(ratio.denominator);
  if (rawDenominator === 0n) throw new RangeError("Percentage-point denominator must not be zero");

  const negative = (rawNumerator < 0n) !== (rawDenominator < 0n);
  const numerator = rawNumerator < 0n ? -rawNumerator : rawNumerator;
  const denominator = rawDenominator < 0n ? -rawDenominator : rawDenominator;
  const scaled = (2n * numerator * 100n + denominator) / (2n * denominator);
  const whole = (scaled / 100n).toString();
  const fraction = (scaled % 100n).toString().padStart(2, "0").replace(/0+$/, "");
  const sign = negative && scaled !== 0n ? "−" : "";
  return `${sign}${whole}${fraction ? `.${fraction}` : ""} จุดเปอร์เซ็นต์`;
}

export function formatExactPercentagePoints(ratio: { numerator: string; denominator: string }): string {
  const rawNumerator = BigInt(ratio.numerator);
  const rawDenominator = BigInt(ratio.denominator);
  if (rawDenominator === 0n) throw new RangeError("Percentage-point denominator must not be zero");
  const negative = (rawNumerator < 0n) !== (rawDenominator < 0n);
  const numerator = rawNumerator < 0n ? -rawNumerator : rawNumerator;
  const denominator = rawDenominator < 0n ? -rawDenominator : rawDenominator;
  return `${negative && numerator !== 0n ? "−" : ""}${numerator}/${denominator} pp`;
}

type FeasibilityResult = Extract<EvaluationResult, { analysisType: "FEASIBILITY" }>;

export function formatFeasibilityStatus(result: FeasibilityResult): string {
  if (result.status === "INFEASIBLE") return "ไม่มีช่วงจำนวนที่สอดคล้อง";
  if (result.status === "NOT_EVALUATED" && result.limitations.includes("NO_TARGET_SELECTED")) {
    return "ยังไม่ได้เลือกเป้าหมาย";
  }
  if (result.completeness === "PARTIAL") return "ผลตามเงื่อนไขที่ทราบ ข้อมูลยังไม่ครบ";
  return result.status === "FEASIBLE" ? "มีช่วงจำนวนที่สอดคล้อง" : "ยังไม่ได้ประเมิน";
}

export function formatFeasibilityBounds({ bounds }: FeasibilityResult): string {
  const count = (value: string) => BigInt(value).toLocaleString("th-TH");
  if (bounds.kind === "FINITE") return `${count(bounds.minimum)}–${count(bounds.maximum)} ชิ้น`;
  if (bounds.kind === "UNBOUNDED") return `ตั้งแต่ ${count(bounds.minimum)} ชิ้นขึ้นไป`;
  if (bounds.kind === "EMPTY") return "ไม่มีจำนวนที่สอดคล้องกับเงื่อนไข";
  if (bounds.minimum === null && bounds.maximum === null) return "ยังระบุช่วงไม่ได้";
  const minimum = bounds.minimum === null ? "ไม่ทราบ" : count(bounds.minimum);
  const maximum = bounds.maximum === null ? "ไม่ทราบ" : count(bounds.maximum);
  return `ขอบเขตจากข้อมูลที่ทราบ ขั้นต่ำ ${minimum} / ขั้นสูง ${maximum} ชิ้น`;
}

const feasibilityNotes: Record<string, string> = {
  NO_TARGET_SELECTED: "ระบุเป้ารายได้หรือกำไรขั้นต้นอย่างน้อยหนึ่งรายการ",
  UNIT_COST_UNKNOWN_FOR_GROSS_PROFIT_TARGET: "ยังไม่ทราบต้นทุนต่อชิ้น จึงยืนยันเป้ากำไรขั้นต้นไม่ได้",
  STOCK_UNKNOWN_BOUNDS_APPLY_ONLY_TO_KNOWN_CONSTRAINTS: "ยังไม่ทราบจำนวนสต็อก ช่วงนี้ใช้เฉพาะเงื่อนไขที่ระบุแล้ว",
  REVENUE_TARGET_WITH_ZERO_PRICE: "ราคาขายเป็นศูนย์ จึงทำรายได้ตามเป้าที่เป็นบวกไม่ได้",
  GROSS_PROFIT_TARGET_WITH_ZERO_PRICE: "ราคาขายเป็นศูนย์ จึงทำกำไรขั้นต้นตามเป้าที่เป็นบวกไม่ได้",
  GROSS_PROFIT_TARGET_WITH_ZERO_UNIT_PROFIT: "กำไรขั้นต้นต่อชิ้นเป็นศูนย์ จึงทำกำไรตามเป้าที่เป็นบวกไม่ได้",
  MINIMUM_QUANTITY_EXCEEDS_MAXIMUM: "จำนวนขั้นต่ำที่ต้องขายสูงกว่าจำนวนสูงสุดตามเงื่อนไข",
  NO_NON_NEGATIVE_QUANTITY_SATISFIES_TARGETS: "ไม่มีจำนวนขายตั้งแต่ศูนย์ขึ้นไปที่ตรงกับเงื่อนไข",
  MAXIMUM_GROSS_PROFIT_BELOW_TARGET: "กำไรขั้นต้นสูงสุดตามสต็อกที่ใช้ได้ต่ำกว่าเป้า",
};

export function formatFeasibilityNote(code: string): string {
  return feasibilityNotes[code] ?? code;
}
