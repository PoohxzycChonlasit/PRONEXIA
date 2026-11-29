"use client";

import { useEffect, useState } from "react";
import type { ComparisonInput } from "@pronexia/contracts";
import { formatRatioPercent, formatSatangInput, formatSatangToThb, parseThbToSatangString } from "../lib/format";
import { useEvaluationLifecycle } from "../hooks/useEvaluationLifecycle";
import { ReportSaveControl } from "./ReportSaveControl";
import { useDraftTransfer } from "./DraftTransfer";

type Draft = {
  basePrice: string; baseCost: string; baseQty: string; baseStock: string;
  scenPrice: string; scenCost: string; scenQty: string; scenStock: string;
};
const INITIAL: Draft = { basePrice: "2000", baseCost: "1300", baseQty: "100", baseStock: "150", scenPrice: "1800", scenCost: "1300", scenQty: "120", scenStock: "150" };
const EMPTY: Draft = { basePrice: "", baseCost: "", baseQty: "", baseStock: "", scenPrice: "", scenCost: "", scenQty: "", scenStock: "" };
const MAX_MONEY = 1_000_000_000_000n;

function TextField({ id, label, value, onChange, hint, maxLength }: { id: string; label: string; value: string; onChange: (value: string) => void; hint?: string; maxLength?: number }) {
  return <label htmlFor={id} className="block text-sm"><span className="text-[#465148]">{label}</span><input id={id} type="text" inputMode="decimal" value={value} onChange={(event) => onChange(event.target.value)} maxLength={maxLength} className="mt-1 w-full rounded-md border border-[#BFC7BE] px-3 py-2 focus:border-[var(--px-forest)]" />{hint && <span className="mt-1 block text-xs text-[#647067]">{hint}</span>}</label>;
}

function parseStock(value: string, compatible: boolean): { units: number; compatible: boolean } | null | undefined {
  if (!value.trim()) return null;
  if (!/^\d+$/.test(value.trim())) return undefined;
  const units = Number(value.trim());
  return Number.isSafeInteger(units) && units <= 1_000_000_000 ? { units, compatible } : undefined;
}

export function ComparisonPanel({ initialInput, active = true }: { initialInput?: ComparisonInput; active?: boolean }) {
  const [draft, setDraft] = useState<Draft>(() => initialInput ? {
    basePrice: formatSatangInput(initialInput.baseline.unitPriceSatang),
    baseCost: initialInput.baseline.unitCostSatang === null ? "" : formatSatangInput(initialInput.baseline.unitCostSatang),
    baseQty: String(initialInput.baseline.salesQuantity),
    baseStock: initialInput.baseline.availableStock === null ? "" : String(initialInput.baseline.availableStock.units),
    scenPrice: initialInput.scenario.pricing.type === "DIRECT" ? formatSatangInput(initialInput.scenario.pricing.unitPriceSatang) : "",
    scenCost: initialInput.scenario.unitCostSatang === null ? "" : formatSatangInput(initialInput.scenario.unitCostSatang),
    scenQty: String(initialInput.scenario.salesQuantity),
    scenStock: initialInput.scenario.availableStock === null ? "" : String(initialInput.scenario.availableStock.units),
  } : EMPTY);
  const [baseStockCompatible, setBaseStockCompatible] = useState(() => initialInput?.baseline.availableStock?.compatible ?? true);
  const [scenarioStockCompatible, setScenarioStockCompatible] = useState(() => initialInput?.scenario.availableStock?.compatible ?? true);
  const [pricingType, setPricingType] = useState<"DIRECT" | "DISCOUNT_BPS">(() => initialInput?.scenario.pricing.type ?? "DIRECT");
  const [discountPct, setDiscountPct] = useState(() => initialInput?.scenario.pricing.type === "DISCOUNT_BPS" ? (initialInput.scenario.pricing.basisPoints / 100).toFixed(2).replace(/\.?0+$/, "") : "");
  const [horizonDays, setHorizonDays] = useState(() => String(initialInput?.context.horizonDays ?? 30));
  const [quantityEvidence, setQuantityEvidence] = useState<"ASSUMPTION" | "REPORTED_OBSERVATION">(() => initialInput?.context.quantityEvidence ?? "ASSUMPTION");
  const [source, setSource] = useState<"MANUAL" | "DEMO">(() => initialInput?.context.source ?? "MANUAL");
  const [productLabel, setProductLabel] = useState(() => initialInput?.context.productLabel ?? "");
  const { setDraftDirty } = useDraftTransfer();
  const { loading, envelope, errorMessage, invalidateDraft: invalidateEvaluation, setValidationError, evaluate } = useEvaluationLifecycle();

  function invalidatePending() { setSource("MANUAL"); setDraftDirty(true); invalidateEvaluation(); }

  useEffect(() => { if (!active) invalidateEvaluation(); }, [active, invalidateEvaluation]);

  function loadSsdComparisonDemo() {
    invalidatePending();
    setSource("DEMO");
    setProductLabel("เสื้อยืดผ้าฝ้าย — ข้อมูลสาธิต");
    setHorizonDays("30");
    setQuantityEvidence("ASSUMPTION");
    setPricingType("DIRECT");
    setDiscountPct("10");
    setBaseStockCompatible(true);
    setScenarioStockCompatible(true);
    setDraft(INITIAL);
  }

  async function handleCompare(event: React.FormEvent) {
    event.preventDefault();
    setDraftDirty(true);
    const basePrice = parseThbToSatangString(draft.basePrice);
    const baseCost = draft.baseCost.trim() === "" ? null : parseThbToSatangString(draft.baseCost);
    const scenCost = draft.scenCost.trim() === "" ? null : parseThbToSatangString(draft.scenCost);
    if (basePrice === null || BigInt(basePrice) > MAX_MONEY || (baseCost !== null && BigInt(baseCost) > MAX_MONEY) || (draft.baseCost.trim() !== "" && baseCost === null) || (draft.scenCost.trim() !== "" && (scenCost === null || BigInt(scenCost) > MAX_MONEY))) {
      setValidationError("กรุณาตรวจสอบราคาขายและต้นทุน ต้องเป็นจำนวนเงิน 0–10,000,000,000 บาท ทศนิยมไม่เกิน 2 ตำแหน่ง"); return;
    }
    if (!/^\d+$/.test(draft.baseQty.trim()) || !/^\d+$/.test(draft.scenQty.trim())) { setValidationError("จำนวนขายต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป"); return; }
    const baseQty = Number(draft.baseQty.trim()); const scenQty = Number(draft.scenQty.trim());
    if (![baseQty, scenQty].every((quantity) => Number.isSafeInteger(quantity) && quantity <= 1_000_000_000)) { setValidationError("จำนวนขายต้องไม่เกิน 1,000,000,000 ชิ้น"); return; }
    const baseStock = parseStock(draft.baseStock, baseStockCompatible); const scenStock = parseStock(draft.scenStock, scenarioStockCompatible);
    if (baseStock === undefined || scenStock === undefined) { setValidationError("สต็อกต้องเป็นจำนวนเต็มไม่เกิน 1,000,000,000 ชิ้น หรือเว้นว่างเมื่อไม่ทราบ"); return; }

    let pricing: ComparisonInput["scenario"]["pricing"];
    if (pricingType === "DIRECT") {
      const scenPrice = parseThbToSatangString(draft.scenPrice);
      if (scenPrice === null || BigInt(scenPrice) > MAX_MONEY) { setValidationError("ราคาทางเลือกต้องอยู่ระหว่าง 0–10,000,000,000 บาท และมีทศนิยมไม่เกิน 2 ตำแหน่ง"); return; }
      pricing = { type: "DIRECT", unitPriceSatang: scenPrice };
    } else {
      const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(discountPct.trim());
      if (!match) { setValidationError("ส่วนลดต้องเป็น 0–100% และมีทศนิยมไม่เกิน 2 ตำแหน่ง"); return; }
      const basisPoints = BigInt(match[1]) * 100n + BigInt((match[2] ?? "").padEnd(2, "0"));
      if (basisPoints > 10_000n) { setValidationError("ส่วนลดต้องอยู่ระหว่าง 0 ถึง 100%"); return; }
      pricing = { type: "DISCOUNT_BPS", basisPoints: Number(basisPoints) };
    }
    if (!/^\d+$/.test(horizonDays) || Number(horizonDays) < 1 || Number(horizonDays) > 366) { setValidationError("ช่วงเวลาต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 366 วัน"); return; }

    await evaluate({
      analysisType: "COMPARISON",
      context: { currency: "THB", taxBasis: "EX_VAT", horizonDays: Number(horizonDays), productLabel: productLabel.trim() || null, source, quantityEvidence },
      baseline: { unitPriceSatang: basePrice, unitCostSatang: baseCost, salesQuantity: baseQty, availableStock: baseStock },
      scenario: { pricing, unitCostSatang: scenCost, salesQuantity: scenQty, availableStock: scenStock },
    });
  }

  const comp = envelope?.resultSnapshot.analysisType === "COMPARISON" ? envelope.resultSnapshot : null;
  const edit = (key: keyof Draft, value: string) => {
    setDraft((current) => ({ ...current, [key]: value }));
    if (value.trim() === "" && key === "baseStock") setBaseStockCompatible(true);
    if (value.trim() === "" && key === "scenStock") setScenarioStockCompatible(true);
    invalidatePending();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-[#58635A]">ล็อกข้อมูลฐานไว้ แล้วปรับหนึ่งทางเลือกเพื่อเทียบผล</p><button type="button" onClick={loadSsdComparisonDemo} className="rounded-md border border-[#BFC7BE] bg-white px-3 py-2 text-sm font-medium hover:bg-[#F3F5F1]">ใส่ข้อมูลสาธิต</button></div>
      <form onSubmit={handleCompare} className="grid gap-4 lg:grid-cols-2">
        <fieldset className="space-y-3 rounded-xl border border-[#D7DCD4] bg-white p-5"><legend className="px-1 text-base font-semibold">ข้อมูลฐาน</legend>
          <TextField id="basePrice" label="ราคาขายต่อชิ้น (บาท)" value={draft.basePrice} onChange={(value) => edit("basePrice", value)} />
          <TextField id="baseCost" label="ต้นทุนต่อชิ้น (บาท, เว้นว่างเมื่อไม่ทราบ)" value={draft.baseCost} onChange={(value) => edit("baseCost", value)} />
          <div className="grid grid-cols-2 gap-3"><TextField id="baseQty" label="จำนวนขาย (ชิ้น)" value={draft.baseQty} onChange={(value) => edit("baseQty", value)} /><div><TextField id="baseStock" label="สต็อก (ชิ้น, ไม่บังคับ)" value={draft.baseStock} onChange={(value) => edit("baseStock", value)} />{draft.baseStock.trim() !== "" && <label className="mt-2 flex items-center gap-1.5 text-xs text-[#58635A]"><input type="checkbox" checked={baseStockCompatible} onChange={(event) => { setBaseStockCompatible(event.target.checked); invalidatePending(); }} />สต็อกสอดคล้องกับจำนวนขายฐาน</label>}</div></div>
        </fieldset>
        <fieldset className="space-y-3 rounded-xl border border-[#D7DCD4] bg-white p-5"><legend className="px-1 text-base font-semibold">ทางเลือก</legend>
          <div className="flex flex-wrap gap-4 text-sm"><label className="flex items-center gap-2"><input type="radio" checked={pricingType === "DIRECT"} onChange={() => { setPricingType("DIRECT"); invalidatePending(); }} />กำหนดราคาเอง</label><label className="flex items-center gap-2"><input type="radio" checked={pricingType === "DISCOUNT_BPS"} onChange={() => { setPricingType("DISCOUNT_BPS"); invalidatePending(); }} />กำหนดส่วนลด</label></div>
          {pricingType === "DIRECT" ? <TextField id="scenPrice" label="ราคาขายทางเลือก (บาท)" value={draft.scenPrice} onChange={(value) => edit("scenPrice", value)} /> : <TextField id="discountPct" label="ส่วนลด (%)" value={discountPct} onChange={(value) => { setDiscountPct(value); invalidatePending(); }} hint="รองรับทศนิยมไม่เกิน 2 ตำแหน่ง" />}
          <TextField id="scenCost" label="ต้นทุนต่อชิ้น (บาท, เว้นว่างเมื่อไม่ทราบ)" value={draft.scenCost} onChange={(value) => edit("scenCost", value)} />
          <div className="grid grid-cols-2 gap-3"><TextField id="scenQty" label="จำนวนขาย (ชิ้น)" value={draft.scenQty} onChange={(value) => edit("scenQty", value)} /><div><TextField id="scenStock" label="สต็อก (ชิ้น, ไม่บังคับ)" value={draft.scenStock} onChange={(value) => edit("scenStock", value)} />{draft.scenStock.trim() !== "" && <label className="mt-2 flex items-center gap-1.5 text-xs text-[#58635A]"><input type="checkbox" checked={scenarioStockCompatible} onChange={(event) => { setScenarioStockCompatible(event.target.checked); invalidatePending(); }} />สต็อกสอดคล้องกับจำนวนขายทางเลือก</label>}</div></div>
        </fieldset>
        <div className="grid gap-3 rounded-xl border border-[#D7DCD4] bg-white p-5 sm:grid-cols-2 lg:col-span-2"><TextField id="comparisonHorizon" label="ช่วงเวลาวิเคราะห์ (วัน)" value={horizonDays} onChange={(value) => { setHorizonDays(value); invalidatePending(); }} /><TextField id="comparisonLabel" label="ชื่อสินค้า/บริบท (ไม่บังคับ)" value={productLabel} maxLength={120} onChange={(value) => { setProductLabel(value); invalidatePending(); }} /><label className="text-sm"><span className="text-[#465148]">ที่มาของจำนวนขาย</span><select value={quantityEvidence} onChange={(event) => { setQuantityEvidence(event.target.value as typeof quantityEvidence); invalidatePending(); }} className="mt-1 w-full rounded-md border border-[#BFC7BE] bg-white px-3 py-2"><option value="ASSUMPTION">สมมติฐานเพื่อจำลอง</option><option value="REPORTED_OBSERVATION">ข้อมูลย้อนหลังที่ผู้ใช้รายงาน</option></select></label><div className="flex items-end"><p className="text-xs text-[#647067]">แหล่งข้อมูล: {source === "DEMO" ? "ข้อมูลสาธิตสังเคราะห์" : "กรอกเอง"}</p></div></div>
        <div className="lg:col-span-2">{errorMessage && <p role="alert" className="mb-3 rounded-md bg-red-50 p-3 text-sm text-[var(--px-negative)]">{errorMessage}</p>}<button type="submit" disabled={loading} className="w-full rounded-md bg-[var(--px-forest)] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1D492F] disabled:opacity-50">{loading ? "กำลังเปรียบเทียบ…" : "เปรียบเทียบผล"}</button></div>
      </form>
      {comp && <section className="rounded-xl border border-[#D7DCD4] bg-white p-5"><h2 className="mb-3 text-lg font-semibold">ผลต่าง (ทางเลือก − ฐาน)</h2><div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><caption className="sr-only">ผลการเงินและสต็อกของฐานและทางเลือก</caption><thead><tr className="border-b border-[#D7DCD4] text-[#58635A]"><th className="py-2">ตัวชี้วัด</th><th className="py-2">ฐาน</th><th className="py-2">ทางเลือก</th><th className="py-2">ผลต่าง</th></tr></thead><tbody className="divide-y divide-[#EEF0EC]"><tr><th scope="row" className="py-3">รายได้</th><td>{formatSatangToThb(comp.baseline.revenueSatang)}</td><td>{formatSatangToThb(comp.scenario.revenueSatang)}</td><td>{formatSatangToThb(comp.delta.revenueSatang)}{comp.delta.revenueRelative && <span className="block text-xs text-[#58635A]">{formatRatioPercent(comp.delta.revenueRelative)}</span>}</td></tr><tr><th scope="row" className="py-3">ต้นทุนขาย</th><td>{comp.baseline.cogsSatang === null ? "ไม่ทราบ" : formatSatangToThb(comp.baseline.cogsSatang)}</td><td>{comp.scenario.cogsSatang === null ? "ไม่ทราบ" : formatSatangToThb(comp.scenario.cogsSatang)}</td><td>{comp.delta.cogsSatang === null ? "ไม่ทราบ" : formatSatangToThb(comp.delta.cogsSatang)}{comp.delta.cogsRelative && <span className="block text-xs text-[#58635A]">{formatRatioPercent(comp.delta.cogsRelative)}</span>}</td></tr><tr><th scope="row" className="py-3">กำไรขั้นต้น</th><td>{comp.baseline.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(comp.baseline.grossProfitSatang)}</td><td>{comp.scenario.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(comp.scenario.grossProfitSatang)}</td><td>{comp.delta.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(comp.delta.grossProfitSatang)}{comp.delta.grossProfitRelative && <span className="block text-xs text-[#58635A]">{formatRatioPercent(comp.delta.grossProfitRelative)}</span>}</td></tr><tr><th scope="row" className="py-3">อัตรากำไรขั้นต้น</th><td>{comp.baseline.grossMargin ? formatRatioPercent(comp.baseline.grossMargin) : "คำนวณไม่ได้"}</td><td>{comp.scenario.grossMargin ? formatRatioPercent(comp.scenario.grossMargin) : "คำนวณไม่ได้"}</td><td>{comp.delta.grossMarginPercentagePoints ? `${comp.delta.grossMarginPercentagePoints.numerator}/${comp.delta.grossMarginPercentagePoints.denominator} pp` : "คำนวณไม่ได้"}</td></tr><tr><th scope="row" className="py-3">สต็อกคงเหลือ</th><td>{comp.baseline.remainingStock ?? "ไม่ทราบ"}</td><td>{comp.scenario.remainingStock ?? "ไม่ทราบ"}</td><td>{comp.delta.remainingStock ?? "ไม่ทราบ"}</td></tr></tbody></table></div><p className="mt-3 text-xs text-[#647067]">ค่า pp เป็นหน่วยร้อยละจุดที่ระบบคำนวณไว้แล้ว แสดงตรงตามผลลัพธ์</p>{BigInt(comp.delta.revenueSatang) > 0n && comp.delta.grossProfitSatang !== null && BigInt(comp.delta.grossProfitSatang) < 0n && <p className="mt-3 rounded-md bg-[#F1F2EE] p-3 text-sm leading-6 text-[#465148]">รายได้เพิ่มขึ้นแต่กำไรขั้นต้นลดลง เพราะต้นทุนขายเพิ่มขึ้นมากกว่ารายได้ที่เพิ่ม</p>}</section>}
      <ReportSaveControl envelope={envelope} canSave={comp !== null} idPrefix="comparison" />
    </div>
  );
}
