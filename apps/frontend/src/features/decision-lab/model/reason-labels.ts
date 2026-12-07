import type { AppLocale } from "../../../lib/app-locale";

export const INVERSE_ENDPOINT_REASON_LABELS: Record<string, string> = {
  NONNEGATIVE_PRICE_FLOOR: "ราคาต้องไม่ต่ำกว่าศูนย์",
  USER_MINIMUM_PRICE: "ราคาขั้นต่ำของธุรกิจ",
  GROSS_PROFIT_TARGET: "เป้ากำไรขั้นต้น",
  USER_MAXIMUM_PRICE: "ราคาสูงสุดของธุรกิจ",
  SUPPORTED_PRICE_CAP: "ขีดจำกัดราคาที่ระบบรองรับ",
};

export const INVERSE_ENDPOINT_REASON_LABELS_EN: Record<string, string> = {
  NONNEGATIVE_PRICE_FLOOR: "Price must be non-negative",
  USER_MINIMUM_PRICE: "Business minimum price",
  GROSS_PROFIT_TARGET: "Gross profit target",
  USER_MAXIMUM_PRICE: "Business maximum price",
  SUPPORTED_PRICE_CAP: "System-supported price cap",
};

export const INVERSE_EMPTY_INTERVAL_REASON_LABELS: Record<string, string> = {
  POSITIVE_TARGET_WITH_ZERO_QUANTITY: "จำนวนขายเป็นศูนย์ จึงทำกำไรตามเป้าที่เป็นบวกไม่ได้",
  MINIMUM_PRICE_EXCEEDS_USER_MAXIMUM: "ราคาขั้นต่ำที่ต้องใช้สูงกว่าราคาสูงสุดของธุรกิจ",
  MINIMUM_PRICE_EXCEEDS_SUPPORTED_CAP: "ราคาขั้นต่ำที่ต้องใช้สูงกว่าขีดจำกัดราคาที่ระบบรองรับ",
  TARGET_EXCEEDS_MAXIMUM_POSSIBLE_GROSS_PROFIT: "เป้ากำไรสูงกว่ากำไรสูงสุดภายในเพดานราคาที่ระบุ",
};

export const INVERSE_EMPTY_INTERVAL_REASON_LABELS_EN: Record<string, string> = {
  POSITIVE_TARGET_WITH_ZERO_QUANTITY: "Sales quantity is zero, so a positive profit target cannot be met",
  MINIMUM_PRICE_EXCEEDS_USER_MAXIMUM: "Required minimum price exceeds the business maximum price",
  MINIMUM_PRICE_EXCEEDS_SUPPORTED_CAP: "Required minimum price exceeds the system-supported price cap",
  TARGET_EXCEEDS_MAXIMUM_POSSIBLE_GROSS_PROFIT: "Profit target exceeds the maximum possible profit within the specified price cap",
};

export function getInverseEndpointReasonLabels(locale: AppLocale = "th"): Record<string, string> {
  return locale === "en" ? INVERSE_ENDPOINT_REASON_LABELS_EN : INVERSE_ENDPOINT_REASON_LABELS;
}

export function getInverseEmptyIntervalReasonLabels(locale: AppLocale = "th"): Record<string, string> {
  return locale === "en" ? INVERSE_EMPTY_INTERVAL_REASON_LABELS_EN : INVERSE_EMPTY_INTERVAL_REASON_LABELS;
}
