"use client";

import { useEffect, useState } from "react";
import type { FeasibilityInput } from "@pronexia/contracts";
import { formatFeasibilityBounds, formatFeasibilityNote, formatFeasibilityStatus, formatSatangInput, formatSatangToThb, formatSignedSatangInput, parseSignedThbToSatangString, parseThbToSatangString } from "../lib/format";
import { useEvaluationLifecycle } from "../hooks/useEvaluationLifecycle";
import { ReportSaveControl } from "./ReportSaveControl";
import { useDraftTransfer } from "./DraftTransfer";

const MAX_MONEY = 1_000_000_000_000n;

function Field({ id, label, value, onChange, placeholder, hint, maxLength }: { id: string; label: string; value: string; onChange: (value: string) => void; placeholder?: string; hint?: string; maxLength?: number }) {
  return <label htmlFor={id} className="block text-sm"><span className="text-[#465148]">{label}</span><input id={id} type="text" inputMode="decimal" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} maxLength={maxLength} className="mt-1 w-full rounded-md border border-[#BFC7BE] px-3 py-2 focus:border-[var(--px-forest)]" />{hint && <span className="mt-1 block text-xs text-[#647067]">{hint}</span>}</label>;
}

export function FeasibilityPanel({ initialInput, active = true }: { initialInput?: FeasibilityInput; active?: boolean }) {
  const [unitPrice, setUnitPrice] = useState(() => initialInput ? formatSatangInput(initialInput.unitPriceSatang) : "");
  const [unitCost, setUnitCost] = useState(() => initialInput ? (initialInput.unitCostSatang === null ? "" : formatSatangInput(initialInput.unitCostSatang)) : "");
  const [costUnknown, setCostUnknown] = useState(() => initialInput?.unitCostSatang === null);
  const [stock, setStock] = useState(() => initialInput ? (initialInput.availableStock === null ? "" : String(initialInput.availableStock)) : "");
  const [stockNotApplicable, setStockNotApplicable] = useState(() => initialInput?.stockConstraint === "NOT_APPLICABLE");
  const [minRevenue, setMinRevenue] = useState(() => initialInput ? (initialInput.minimumRevenueSatang === null ? "" : formatSatangInput(initialInput.minimumRevenueSatang)) : "");
  const [minProfit, setMinProfit] = useState(() => initialInput ? (initialInput.minimumGrossProfitSatang === null ? "" : formatSignedSatangInput(initialInput.minimumGrossProfitSatang)) : "");
  const [horizonDays, setHorizonDays] = useState(() => String(initialInput?.context.horizonDays ?? 30));
  const [quantityEvidence, setQuantityEvidence] = useState<"ASSUMPTION" | "REPORTED_OBSERVATION">(() => initialInput?.context.quantityEvidence ?? "ASSUMPTION");
  const [source, setSource] = useState<"MANUAL" | "DEMO">(() => initialInput?.context.source ?? "MANUAL");
  const [productLabel, setProductLabel] = useState(() => initialInput?.context.productLabel ?? "");
  const { setDraftDirty } = useDraftTransfer();
  const { loading, envelope, errorMessage, invalidateDraft: invalidateEvaluation, setValidationError, evaluate } = useEvaluationLifecycle();

  function invalidatePending() { setSource("MANUAL"); setDraftDirty(true); invalidateEvaluation(); }

  useEffect(() => { if (!active) invalidateEvaluation(); }, [active, invalidateEvaluation]);

  function loadFeasibilityDemo() {
    invalidatePending(); setSource("DEMO"); setProductLabel("เป้าหมายการขาย — ข้อมูลสาธิต"); setUnitPrice("1800"); setUnitCost("1300"); setCostUnknown(false); setStock("150"); setStockNotApplicable(false); setMinRevenue(""); setMinProfit("70000"); setHorizonDays("30"); setQuantityEvidence("ASSUMPTION");
  }

  async function handleSolve(event: React.FormEvent) {
    event.preventDefault();
    setDraftDirty(true);
    const priceSatang = parseThbToSatangString(unitPrice);
    if (priceSatang === null || BigInt(priceSatang) > MAX_MONEY) { setValidationError("ราคาต้องอยู่ระหว่าง 0–10,000,000,000 บาท และมีทศนิยมไม่เกิน 2 ตำแหน่ง"); return; }
    let costSatang: string | null = null;
    if (!costUnknown) {
      costSatang = parseThbToSatangString(unitCost);
      if (costSatang === null || BigInt(costSatang) > MAX_MONEY) { setValidationError("ต้นทุนต้องอยู่ระหว่าง 0–10,000,000,000 บาท หรือเลือกไม่ทราบต้นทุน"); return; }
    }
    let stockValue: number | null = null;
    if (!stockNotApplicable && stock.trim() !== "") {
      if (!/^\d+$/.test(stock.trim())) { setValidationError("สต็อกต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป หรือเว้นว่างเมื่อไม่ทราบ"); return; }
      stockValue = Number(stock.trim());
      if (!Number.isSafeInteger(stockValue) || stockValue > 1_000_000_000) { setValidationError("สต็อกต้องไม่เกิน 1,000,000,000 ชิ้น"); return; }
    }
    let revenueTarget: string | null = null;
    if (minRevenue.trim() !== "") {
      revenueTarget = parseThbToSatangString(minRevenue);
      if (revenueTarget === null || revenueTarget.length > 101) { setValidationError("เป้ารายได้ต้องเป็นจำนวนเงินบาทที่มีทศนิยมไม่เกิน 2 ตำแหน่ง"); return; }
    }
    let profitTarget: string | null = null;
    if (minProfit.trim() !== "") {
      profitTarget = parseSignedThbToSatangString(minProfit);
      if (profitTarget === null || profitTarget.replace("-", "").length > 101) { setValidationError("เป้ากำไรขั้นต้นต้องเป็นจำนวนเงินบาทที่มีทศนิยมไม่เกิน 2 ตำแหน่ง ใส่ค่าติดลบได้"); return; }
    }
    if (!/^\d+$/.test(horizonDays) || Number(horizonDays) < 1 || Number(horizonDays) > 366) { setValidationError("ช่วงเวลาต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 366 วัน"); return; }
    await evaluate({
      analysisType: "FEASIBILITY",
      context: { currency: "THB", taxBasis: "EX_VAT", horizonDays: Number(horizonDays), productLabel: productLabel.trim() || null, source, quantityEvidence },
      unitPriceSatang: priceSatang, unitCostSatang: costSatang, availableStock: stockValue,
      stockConstraint: stockNotApplicable ? "NOT_APPLICABLE" : stockValue === null ? "UNKNOWN" : "APPLICABLE",
      minimumRevenueSatang: revenueTarget, minimumGrossProfitSatang: profitTarget,
    });
  }

  const feas = envelope?.resultSnapshot.analysisType === "FEASIBILITY" ? envelope.resultSnapshot : null;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-[#58635A]">คำนวณช่วงจำนวนที่สอดคล้องกับเป้าหมาย ไม่ได้รับรองว่าจะขายได้จริง</p><button type="button" onClick={loadFeasibilityDemo} className="rounded-md border border-[#BFC7BE] bg-white px-3 py-2 text-sm font-medium hover:bg-[#F3F5F1]">ใส่ข้อมูลสาธิต</button></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={handleSolve} className="space-y-4 rounded-xl border border-[#D7DCD4] bg-white p-5">
          <h2 className="text-base font-semibold">เงื่อนไขและเป้าหมาย</h2>
          <Field id="feasPrice" label="ราคาขายต่อชิ้น (บาท)" value={unitPrice} onChange={(value) => { setUnitPrice(value); invalidatePending(); }} />
          <div><div className="flex items-center justify-between gap-3"><label htmlFor="feasCost" className="text-sm text-[#465148]">ต้นทุนต่อชิ้น (บาท)</label><label className="flex items-center gap-2 text-xs text-[#58635A]"><input type="checkbox" checked={costUnknown} onChange={(event) => { setCostUnknown(event.target.checked); invalidatePending(); }} />ไม่ทราบ</label></div><input id="feasCost" type="text" inputMode="decimal" disabled={costUnknown} value={costUnknown ? "" : unitCost} onChange={(event) => { setUnitCost(event.target.value); invalidatePending(); }} className="mt-1 w-full rounded-md border border-[#BFC7BE] px-3 py-2 disabled:bg-[#F1F2EE]" /></div>
          <label className="flex items-center gap-2 text-sm text-[#465148]">
            <input type="checkbox" checked={stockNotApplicable} onChange={(event) => { setStockNotApplicable(event.target.checked); invalidatePending(); }} />
            ไม่ใช้สต็อกเป็นเงื่อนไข
          </label>
          {!stockNotApplicable && <Field id="feasStock" label="สต็อกที่ใช้ได้ (ชิ้น)" value={stock} onChange={(value) => { setStock(value); invalidatePending(); }} hint="เว้นว่างเมื่อไม่ทราบจำนวนสต็อก" />}
          <Field id="feasRevenue" label="เป้ารายได้ขั้นต่ำ (บาท, ไม่บังคับ)" value={minRevenue} onChange={(value) => { setMinRevenue(value); invalidatePending(); }} />
          <Field id="feasProfit" label="เป้ากำไรขั้นต้นขั้นต่ำ (บาท, ไม่บังคับ)" value={minProfit} onChange={(value) => { setMinProfit(value); invalidatePending(); }} hint="ใส่ค่าติดลบได้ เช่น −5,000 บาท คือยอมขาดทุนได้ไม่เกิน 5,000 บาท" />
          <Field id="feasLabel" label="บริบทเป้าหมาย (ไม่บังคับ)" value={productLabel} maxLength={120} onChange={(value) => { setProductLabel(value); invalidatePending(); }} />
          <div className="grid gap-3 sm:grid-cols-2"><Field id="feasHorizon" label="ช่วงเวลาวิเคราะห์ (วัน)" value={horizonDays} onChange={(value) => { setHorizonDays(value); invalidatePending(); }} /><label htmlFor="feasEvidence" className="text-sm"><span className="text-[#465148]">ที่มาของจำนวนขาย</span><select id="feasEvidence" value={quantityEvidence} onChange={(event) => { setQuantityEvidence(event.target.value as typeof quantityEvidence); invalidatePending(); }} className="mt-1 w-full rounded-md border border-[#BFC7BE] bg-white px-3 py-2"><option value="ASSUMPTION">สมมติฐานเพื่อจำลอง</option><option value="REPORTED_OBSERVATION">ข้อมูลย้อนหลังที่ผู้ใช้รายงาน</option></select></label></div>
          {errorMessage && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-[var(--px-negative)]">{errorMessage}</p>}
          <button type="submit" disabled={loading} className="w-full rounded-md bg-[var(--px-forest)] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1D492F] disabled:opacity-50">{loading ? "กำลังคำนวณ…" : "คำนวณช่วงจำนวน"}</button>
        </form>
        <section className="rounded-xl border border-[#D7DCD4] bg-white p-5" aria-live="polite">
          <h2 className="text-base font-semibold">ช่วงจำนวนที่สอดคล้องกับเป้าหมาย</h2>
          {!feas ? (
            <p className="mt-3 text-sm leading-6 text-[#647067]">ระบุเป้าหมายอย่างน้อยหนึ่งรายการ แล้วกดคำนวณ ระบบจะแสดงช่วงเชิงคณิตศาสตร์จากข้อมูลที่ระบุ</p>
          ) : (
            <div className="mt-4 space-y-3">
              <div className="rounded-lg bg-[#F1F2EE] p-4">
                <p className="text-xs text-[#58635A]">สถานะ</p>
                <p data-testid="feas-status" className="mt-1 text-lg font-semibold">{formatFeasibilityStatus(feas)}</p>
                <p data-testid="feas-bounds" className="mt-1 text-sm">{formatFeasibilityBounds(feas)}</p>
                {feas.bounds.kind === "EMPTY" && <p className="mt-1 text-sm">{formatFeasibilityNote(feas.bounds.reason)}</p>}
                {feas.maxGrossProfitSatang != null && <p className="mt-2 text-sm">กำไรขั้นต้นสูงสุด: {formatSatangToThb(feas.maxGrossProfitSatang)}</p>}
                {feas.shortfallGrossProfitSatang != null && <p className="mt-1 text-sm">กำไรที่ขาดจากเป้า: {formatSatangToThb(feas.shortfallGrossProfitSatang)}</p>}
              </div>
              <div className="rounded-md border border-[#E5E8E2] p-3">
                <p className="text-xs font-semibold text-[#465148]">ข้อจำกัด</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-5 text-[#465148]">
                  <li>ช่วงที่คำนวณได้อาศัยเงื่อนไขทางคณิตศาสตร์ ผลขายจริงอาจต่างจากสมมติฐาน</li>
                  {feas.limitations.map((limitation) => <li key={limitation}>{formatFeasibilityNote(limitation)}</li>)}
                </ul>
              </div>
            </div>
          )}
        </section>
        <ReportSaveControl envelope={envelope} canSave={feas !== null && feas.status !== "NOT_EVALUATED"} idPrefix="feasibility" />
      </div>
    </div>
  );
}
