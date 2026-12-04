import { describe, expect, it } from "vitest";
import { formatInverseLimitation } from "./financial-presentation";

describe("formatInverseLimitation", () => {
  it.each([
    ["NO_TARGET_SELECTED", "ยังไม่ได้เลือกเป้ากำไร จึงไม่มีช่วงราคาหรือผลการเงินให้บันทึก"],
    ["POSITIVE_GROSS_PROFIT_TARGET_WITH_ZERO_QUANTITY", "จำนวนขายเป็นศูนย์ ทำให้กำไรขั้นต้นเป็นศูนย์ไม่ว่าราคาต่อชิ้นจะเป็นเท่าใด"],
    ["UNIT_COST_UNKNOWN_FOR_INVERSE_PRICING", "ยังไม่ทราบต้นทุนต่อชิ้น จึงคำนวณราคาที่ทำให้ถึงเป้ากำไรไม่ได้"],
    ["MINIMUM_REQUIRED_PRICE_EXCEEDS_BUSINESS_MAXIMUM", "ราคาที่ต้องใช้สูงกว่าราคาสูงสุดของธุรกิจที่ระบุ"],
    ["MINIMUM_REQUIRED_PRICE_OUTSIDE_SUPPORTED_DOMAIN", "ราคาที่ต้องใช้สูงกว่าขีดจำกัดราคาที่ระบบรองรับ"],
    ["BUSINESS_PRICE_BOUNDS_OUTSIDE_SUPPORTED_DOMAIN", "ขอบเขตราคาของธุรกิจอยู่นอกช่วงราคาที่ระบบรองรับ"],
    ["TARGET_EXCEEDS_MAXIMUM_POSSIBLE_GROSS_PROFIT", "เป้ากำไรสูงกว่ากำไรสูงสุดภายในเพดานราคาที่ระบุ"],
  ])("keeps the established Thai explanation for %s", (code, label) => {
    expect(formatInverseLimitation(code)).toBe(label);
  });

  it("preserves forward compatibility for an unrecognized limitation", () => {
    expect(formatInverseLimitation("NEW_SERVER_LIMITATION")).toBe("NEW_SERVER_LIMITATION");
  });

  it.each(["constructor", "__proto__", "toString"])("passes through inherited key %s", (code) => {
    expect(formatInverseLimitation(code)).toBe(code);
  });
});
