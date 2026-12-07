import type { EvaluationResult } from "@pronexia/contracts";
import type { AppLocale } from "./app-locale";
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

const INVERSE_ENDPOINT_REASON_LABELS_EN: Record<string, string> = {
  NONNEGATIVE_PRICE_FLOOR: "Non-negative price floor",
  USER_MINIMUM_PRICE: "Business minimum price",
  GROSS_PROFIT_TARGET: "Gross profit target",
  USER_MAXIMUM_PRICE: "Business maximum price",
  SUPPORTED_PRICE_CAP: "System supported price cap",
};

const INVERSE_EMPTY_INTERVAL_REASON_LABELS_EN: Record<string, string> = {
  POSITIVE_TARGET_WITH_ZERO_QUANTITY: "Sales quantity is zero, so a positive profit target cannot be reached",
  MINIMUM_PRICE_EXCEEDS_USER_MAXIMUM: "Minimum required price exceeds the business maximum price",
  MINIMUM_PRICE_EXCEEDS_SUPPORTED_CAP: "Minimum required price exceeds the system supported price cap",
  TARGET_EXCEEDS_MAXIMUM_POSSIBLE_GROSS_PROFIT: "Profit target exceeds maximum possible gross profit within the price ceiling",
};

const INVERSE_LIMITATION_LABELS_EN: Record<string, string> = {
  NO_TARGET_SELECTED: "No profit target selected, so there is no price interval or financial result to save",
  POSITIVE_GROSS_PROFIT_TARGET_WITH_ZERO_QUANTITY: "Sales quantity is zero, so gross profit is zero regardless of unit price",
  UNIT_COST_UNKNOWN_FOR_INVERSE_PRICING: "Unit cost is unknown, so the required unit price for the profit target cannot be computed",
  MINIMUM_REQUIRED_PRICE_EXCEEDS_BUSINESS_MAXIMUM: "Minimum required price exceeds the specified business maximum price",
  MINIMUM_REQUIRED_PRICE_OUTSIDE_SUPPORTED_DOMAIN: "Minimum required price exceeds the system supported price limit",
  BUSINESS_PRICE_BOUNDS_OUTSIDE_SUPPORTED_DOMAIN: "Business price bounds fall outside the system supported price range",
  TARGET_EXCEEDS_MAXIMUM_POSSIBLE_GROSS_PROFIT: "Profit target exceeds maximum possible gross profit within the price ceiling",
};

export function formatInverseLimitation(code: string, locale: AppLocale = "th"): string {
  const map = locale === "th" ? INVERSE_LIMITATION_LABELS : INVERSE_LIMITATION_LABELS_EN;
  if (Object.prototype.hasOwnProperty.call(map, code)) {
    return map[code];
  }
  return code;
}

export function formatInverseEndpoint(
  endpoint: { satang: string; reasons: string[] },
  locale: AppLocale = "th",
): string {
  const map = locale === "th" ? INVERSE_ENDPOINT_REASON_LABELS : INVERSE_ENDPOINT_REASON_LABELS_EN;
  return `${formatSatangToThb(endpoint.satang)} · ${endpoint.reasons
    .map((reason) => map[reason] ?? reason)
    .join(" / ")}`;
}

export function formatInverseInterval(
  interval: InversePricingResult["businessPriceInterval"],
  locale: AppLocale = "th",
): string {
  const isTh = locale === "th";
  if (interval.kind === "FINITE") {
    return isTh
      ? `ตั้งแต่ ${formatInverseEndpoint(interval.minimum, locale)} ถึง ${formatInverseEndpoint(interval.maximum, locale)}`
      : `From ${formatInverseEndpoint(interval.minimum, locale)} to ${formatInverseEndpoint(interval.maximum, locale)}`;
  }
  if (interval.kind === "UNBOUNDED") {
    return isTh
      ? `ตั้งแต่ ${formatInverseEndpoint(interval.minimum, locale)} ขึ้นไป ไม่มีเพดานธุรกิจที่ระบุ`
      : `From ${formatInverseEndpoint(interval.minimum, locale)} and above (no business ceiling specified)`;
  }
  if (interval.kind === "EMPTY") {
    const emptyMap = isTh ? INVERSE_EMPTY_INTERVAL_REASON_LABELS : INVERSE_EMPTY_INTERVAL_REASON_LABELS_EN;
    const cap = interval.maximum
      ? (isTh ? ` เพดานที่ทราบคือ ${formatInverseEndpoint(interval.maximum, locale)}` : ` Known ceiling: ${formatInverseEndpoint(interval.maximum, locale)}`)
      : "";
    const floor = interval.minimum
      ? (isTh ? ` ราคาขั้นต่ำที่คำนวณได้คือ ${formatInverseEndpoint(interval.minimum, locale)}` : ` Computed minimum price: ${formatInverseEndpoint(interval.minimum, locale)}`)
      : "";
    return isTh
      ? `ไม่มีช่วงราคาที่สอดคล้อง: ${emptyMap[interval.reason] ?? interval.reason}.${floor}${cap}`
      : `No feasible price interval: ${emptyMap[interval.reason] ?? interval.reason}.${floor}${cap}`;
  }
  if (interval.kind === "UNKNOWN") {
    return isTh
      ? "ยังระบุช่วงราคาไม่ได้ เพราะยังไม่ทราบต้นทุนต่อชิ้น"
      : "Price interval cannot be determined because unit cost is unknown";
  }
  return isTh
    ? "ยังไม่ได้ประเมิน เพราะยังไม่ได้เลือกเป้ากำไรขั้นต้น"
    : "Not evaluated because no gross profit target was selected";
}

export function formatInverseStatus(result: InversePricingResult, locale: AppLocale = "th"): string {
  const isTh = locale === "th";
  if (result.status === "NOT_EVALUATED") return isTh ? "ยังไม่ได้เลือกเป้ากำไรขั้นต้น" : "No gross profit target selected";
  if (result.status === "INFEASIBLE") return formatInverseInterval(result.businessPriceInterval, locale);
  if (result.status === "PARTIAL" && result.supportedPriceInterval.kind === "EMPTY") {
    return isTh
      ? `เป้าหมายเกินขอบเขตราคาที่ระบบรองรับ: ${formatInverseInterval(result.supportedPriceInterval, locale)}`
      : `Target exceeds system supported price range: ${formatInverseInterval(result.supportedPriceInterval, locale)}`;
  }
  if (result.status === "PARTIAL") {
    return isTh
      ? "ยังระบุช่วงราคาหรือผลการเงินได้ไม่ครบ เพราะยังไม่ทราบต้นทุนต่อชิ้น"
      : "Price interval or financial results are incomplete because unit cost is unknown";
  }
  return isTh
    ? "มีช่วงราคาที่เป็นไปตามเป้ากำไรและขอบเขตที่ระบุ"
    : "Feasible price interval satisfies the profit target and bounds";
}
