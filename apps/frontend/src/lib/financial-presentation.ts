import type { EvaluationResult } from "@pronexia/contracts";
import { formatSatangToThb } from "./format";

export const MAX_MONEY_SATANG = 1_000_000_000_000n;

export type InversePricingResult = Extract<EvaluationResult, { analysisType: "INVERSE_PRICING" }>;

export const INVERSE_ENDPOINT_REASON_LABELS: Record<string, string> = {
  NONNEGATIVE_PRICE_FLOOR: "ราคาต้องไม่ต่ำกว่าศูนย์",
  USER_MINIMUM_PRICE: "ราคาขั้นต่ำของธุรกิจ",
  GROSS_PROFIT_TARGET: "เป้ากำไรขั้นต้น",
  USER_MAXIMUM_PRICE: "ราคาสูงสุดของธุรกิจ",
  SUPPORTED_PRICE_CAP: "ขีดจำกัดราคาที่ระบบรองรับ",
};

export const INVERSE_EMPTY_INTERVAL_REASON_LABELS: Record<string, string> = {
  POSITIVE_TARGET_WITH_ZERO_QUANTITY: "จำนวนขายเป็นศูนย์ จึงทำกำไรตามเป้าที่เป็นบวกไม่ได้",
  MINIMUM_PRICE_EXCEEDS_USER_MAXIMUM: "ราคาขั้นต่ำที่ต้องใช้สูงกว่าราคาสูงสุดของธุรกิจ",
  MINIMUM_PRICE_EXCEEDS_SUPPORTED_CAP: "ราคาขั้นต่ำที่ต้องใช้สูงกว่าขีดจำกัดราคาที่ระบบรองรับ",
  TARGET_EXCEEDS_MAXIMUM_POSSIBLE_GROSS_PROFIT: "เป้ากำไรสูงกว่ากำไรสูงสุดภายในเพดานราคาที่ระบุ",
};

export const INVERSE_LIMITATION_LABELS: Record<string, string> = {
  NO_TARGET_SELECTED: "ยังไม่ได้เลือกเป้ากำไร จึงไม่มีช่วงราคาหรือผลการเงินให้บันทึก",
  POSITIVE_GROSS_PROFIT_TARGET_WITH_ZERO_QUANTITY: "จำนวนขายเป็นศูนย์ ทำให้กำไรขั้นต้นเป็นศูนย์ไม่ว่าราคาต่อชิ้นจะเป็นเท่าใด",
  UNIT_COST_UNKNOWN_FOR_INVERSE_PRICING: "ยังไม่ทราบต้นทุนต่อชิ้น จึงคำนวณราคาที่ทำให้ถึงเป้ากำไรไม่ได้",
  MINIMUM_REQUIRED_PRICE_EXCEEDS_BUSINESS_MAXIMUM: "ราคาที่ต้องใช้สูงกว่าราคาสูงสุดของธุรกิจที่ระบุ",
  MINIMUM_REQUIRED_PRICE_OUTSIDE_SUPPORTED_DOMAIN: "ราคาที่ต้องใช้สูงกว่าขีดจำกัดราคาที่ระบบรองรับ",
  BUSINESS_PRICE_BOUNDS_OUTSIDE_SUPPORTED_DOMAIN: "ขอบเขตราคาของธุรกิจอยู่นอกช่วงราคาที่ระบบรองรับ",
  TARGET_EXCEEDS_MAXIMUM_POSSIBLE_GROSS_PROFIT: "เป้ากำไรสูงกว่ากำไรสูงสุดภายในเพดานราคาที่ระบุ",
};

export function formatInverseLimitation(code: string): string {
  if (Object.prototype.hasOwnProperty.call(INVERSE_LIMITATION_LABELS, code)) {
    return INVERSE_LIMITATION_LABELS[code];
  }
  return code;
}

export function formatInverseEndpoint(endpoint: { satang: string; reasons: string[] }): string {
  return `${formatSatangToThb(endpoint.satang)} · ${endpoint.reasons
    .map((reason) => INVERSE_ENDPOINT_REASON_LABELS[reason] ?? reason)
    .join(" / ")}`;
}

export function formatInverseInterval(interval: InversePricingResult["businessPriceInterval"]): string {
  if (interval.kind === "FINITE") {
    return `ตั้งแต่ ${formatInverseEndpoint(interval.minimum)} ถึง ${formatInverseEndpoint(interval.maximum)}`;
  }
  if (interval.kind === "UNBOUNDED") {
    return `ตั้งแต่ ${formatInverseEndpoint(interval.minimum)} ขึ้นไป ไม่มีเพดานธุรกิจที่ระบุ`;
  }
  if (interval.kind === "EMPTY") {
    const cap = interval.maximum ? ` เพดานที่ทราบคือ ${formatInverseEndpoint(interval.maximum)}` : "";
    const floor = interval.minimum ? ` ราคาขั้นต่ำที่คำนวณได้คือ ${formatInverseEndpoint(interval.minimum)}` : "";
    return `ไม่มีช่วงราคาที่สอดคล้อง: ${INVERSE_EMPTY_INTERVAL_REASON_LABELS[interval.reason] ?? interval.reason}.${floor}${cap}`;
  }
  if (interval.kind === "UNKNOWN") {
    return "ยังระบุช่วงราคาไม่ได้ เพราะยังไม่ทราบต้นทุนต่อชิ้น";
  }
  return "ยังไม่ได้ประเมิน เพราะยังไม่ได้เลือกเป้ากำไรขั้นต้น";
}

export function formatInverseStatus(result: InversePricingResult): string {
  if (result.status === "NOT_EVALUATED") return "ยังไม่ได้เลือกเป้ากำไรขั้นต้น";
  if (result.status === "INFEASIBLE") return formatInverseInterval(result.businessPriceInterval);
  if (result.status === "PARTIAL" && result.supportedPriceInterval.kind === "EMPTY") {
    return `เป้าหมายเกินขอบเขตราคาที่ระบบรองรับ: ${formatInverseInterval(result.supportedPriceInterval)}`;
  }
  if (result.status === "PARTIAL") {
    return "ยังระบุช่วงราคาหรือผลการเงินได้ไม่ครบ เพราะยังไม่ทราบต้นทุนต่อชิ้น";
  }
  return "มีช่วงราคาที่เป็นไปตามเป้ากำไรและขอบเขตที่ระบุ";
}
