import type { EvaluationResult } from "@pronexia/contracts";
import type { AppLocale } from "./app-locale";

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

export function formatPercentagePoints(
  ratio: { numerator: string; denominator: string },
  locale: AppLocale = "th",
): string {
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
  return `${sign}${whole}${fraction ? `.${fraction}` : ""} ${locale === "th" ? "จุดเปอร์เซ็นต์" : "percentage points"}`;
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

export function formatFeasibilityStatus(result: FeasibilityResult, locale: AppLocale = "th"): string {
  const isTh = locale === "th";
  if (result.status === "INFEASIBLE") return isTh ? "ไม่มีช่วงจำนวนที่สอดคล้อง" : "No feasible quantity range";
  if (result.status === "NOT_EVALUATED" && result.limitations.includes("NO_TARGET_SELECTED")) {
    return isTh ? "ยังไม่ได้เลือกเป้าหมาย" : "No target selected";
  }
  if (result.completeness === "PARTIAL") return isTh ? "ผลตามเงื่อนไขที่ทราบ ข้อมูลยังไม่ครบ" : "Partial result based on known constraints";
  return result.status === "FEASIBLE"
    ? (isTh ? "มีช่วงจำนวนที่สอดคล้อง" : "Feasible quantity range")
    : (isTh ? "ยังไม่ได้ประเมิน" : "Not evaluated");
}

export function formatFeasibilityBounds({ bounds }: FeasibilityResult, locale: AppLocale = "th"): string {
  const isTh = locale === "th";
  const count = (value: string) => BigInt(value).toLocaleString(isTh ? "th-TH" : "en-US");
  if (bounds.kind === "FINITE") return isTh ? `${count(bounds.minimum)}–${count(bounds.maximum)} ชิ้น` : `${count(bounds.minimum)}–${count(bounds.maximum)} units`;
  if (bounds.kind === "UNBOUNDED") return isTh ? `ตั้งแต่ ${count(bounds.minimum)} ชิ้นขึ้นไป` : `${count(bounds.minimum)} units or more`;
  if (bounds.kind === "EMPTY") return isTh ? "ไม่มีจำนวนที่สอดคล้องกับเงื่อนไข" : "No quantity satisfies the constraints";
  if (bounds.minimum === null && bounds.maximum === null) return isTh ? "ยังระบุช่วงไม่ได้" : "Range cannot be determined yet";
  const minimum = bounds.minimum === null ? (isTh ? "ไม่ทราบ" : "Unknown") : count(bounds.minimum);
  const maximum = bounds.maximum === null ? (isTh ? "ไม่ทราบ" : "Unknown") : count(bounds.maximum);
  return isTh
    ? `ขอบเขตจากข้อมูลที่ทราบ ขั้นต่ำ ${minimum} / ขั้นสูง ${maximum} ชิ้น`
    : `Bounds from known data: min ${minimum} / max ${maximum} units`;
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

const feasibilityNotesEn: Record<string, string> = {
  NO_TARGET_SELECTED: "Specify at least one revenue or gross profit target",
  UNIT_COST_UNKNOWN_FOR_GROSS_PROFIT_TARGET: "Unit cost is unknown, so the gross profit target cannot be verified",
  STOCK_UNKNOWN_BOUNDS_APPLY_ONLY_TO_KNOWN_CONSTRAINTS: "Available stock is unknown; this range reflects only known constraints",
  REVENUE_TARGET_WITH_ZERO_PRICE: "Unit price is zero, so a positive revenue target cannot be reached",
  GROSS_PROFIT_TARGET_WITH_ZERO_PRICE: "Unit price is zero, so a positive gross profit target cannot be reached",
  GROSS_PROFIT_TARGET_WITH_ZERO_UNIT_PROFIT: "Unit gross profit is zero, so a positive profit target cannot be reached",
  MINIMUM_QUANTITY_EXCEEDS_MAXIMUM: "Minimum required quantity exceeds the maximum allowed by constraints",
  NO_NON_NEGATIVE_QUANTITY_SATISFIES_TARGETS: "No non-negative sales quantity satisfies the constraints",
  MAXIMUM_GROSS_PROFIT_BELOW_TARGET: "Maximum gross profit within available stock is below the target",
};

export function formatFeasibilityNote(code: string, locale: AppLocale = "th"): string {
  return (locale === "th" ? feasibilityNotes[code] : feasibilityNotesEn[code]) ?? code;
}
