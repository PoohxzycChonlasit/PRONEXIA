"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { EvaluationEnvelope, EvaluationInput } from "@pronexia/contracts";
import { formatRatioPercent, formatSatangInput, formatSatangToThb, parseThbToSatangString } from "../../../lib/format";
import { useEvaluationLifecycle } from "../../../hooks/useEvaluationLifecycle";
import { useDraftTransfer } from "../../../components/DraftTransfer";
import { ReportSaveControl } from "../../../components/ReportSaveControl";
import { DsButton, DsNotice } from "../../../ui";
import { FinancialCompositionBar, InventoryBalanceBar } from "../../../components/ds/FinancialCharts";
import { useAppLocale } from "../../../lib/app-locale";

type FormSource = "MANUAL" | "DEMO";
type AnalysisInput = Extract<EvaluationInput, { analysisType: "ANALYSIS" }>;

interface RetainedAnalysisState {
  productLabel: string;
  unitPriceThb: string;
  unitCostThb: string;
  costUnknown: boolean;
  salesQuantity: string;
  availableStock: string;
  stockCompatible: boolean;
  horizonDays: string;
  quantityEvidence: "ASSUMPTION" | "REPORTED_OBSERVATION";
  source: FormSource;
  needsRecalculation: boolean;
  envelope: EvaluationEnvelope | null;
}

export function AnalysisPanel({
  initialInput,
}: {
  active?: boolean;
  initialInput?: AnalysisInput;
}) {
  const { isTh } = useAppLocale();
  const { pendingInput, pendingSave, transferRevision, setDraftDirty, getRetainedPanel, setRetainedPanel } = useDraftTransfer();
  const mountRevisionRef = useRef(transferRevision);
  const retained = getRetainedPanel<RetainedAnalysisState>("ANALYSIS");
  const saveInFlight = pendingSave?.status === "SAVING";
  const analysisInput = initialInput ?? (pendingInput?.analysisType === "ANALYSIS" ? pendingInput : null);

  const [productLabel, setProductLabel] = useState(() => retained?.productLabel ?? analysisInput?.context.productLabel ?? pendingInput?.context.productLabel ?? "");
  const [unitPriceThb, setUnitPriceThb] = useState(() => retained?.unitPriceThb ?? (analysisInput ? formatSatangInput(analysisInput.unitPriceSatang) : ""));
  const [unitCostThb, setUnitCostThb] = useState(() =>
    retained?.unitCostThb ?? (analysisInput?.unitCostSatang == null ? "" : formatSatangInput(analysisInput.unitCostSatang)),
  );
  const [costUnknown, setCostUnknown] = useState(() => retained?.costUnknown ?? (analysisInput?.unitCostSatang === null));
  const [salesQuantity, setSalesQuantity] = useState(() => retained?.salesQuantity ?? (analysisInput ? String(analysisInput.salesQuantity) : ""));
  const [availableStock, setAvailableStock] = useState(() =>
    retained?.availableStock ?? (analysisInput ? (analysisInput.availableStock === null ? "" : String(analysisInput.availableStock.units)) : ""),
  );
  const [stockCompatible, setStockCompatible] = useState(() => retained?.stockCompatible ?? (analysisInput?.availableStock?.compatible ?? false));
  const [horizonDays, setHorizonDays] = useState(() => retained?.horizonDays ?? String(analysisInput?.context.horizonDays ?? pendingInput?.context.horizonDays ?? 30));
  const [quantityEvidence, setQuantityEvidence] = useState<"ASSUMPTION" | "REPORTED_OBSERVATION">(
    () => retained?.quantityEvidence ?? analysisInput?.context.quantityEvidence ?? pendingInput?.context.quantityEvidence ?? "ASSUMPTION",
  );
  const [source, setSource] = useState<FormSource>(() => retained?.source ?? analysisInput?.context.source ?? pendingInput?.context.source ?? "MANUAL");
  const [needsRecalculation, setNeedsRecalculation] = useState(() => retained?.needsRecalculation ?? false);

  const { loading, envelope, errorMessage, invalidateDraft: invalidateEvaluation, setValidationError, evaluate } =
    useEvaluationLifecycle(retained?.envelope);

  const latestRef = useRef<RetainedAnalysisState>({
    productLabel,
    unitPriceThb,
    unitCostThb,
    costUnknown,
    salesQuantity,
    availableStock,
    stockCompatible,
    horizonDays,
    quantityEvidence,
    source,
    needsRecalculation,
    envelope,
  });

  useEffect(() => {
    latestRef.current = {
      productLabel,
      unitPriceThb,
      unitCostThb,
      costUnknown,
      salesQuantity,
      availableStock,
      stockCompatible,
      horizonDays,
      quantityEvidence,
      source,
      needsRecalculation,
      envelope,
    };
  }, [
    productLabel,
    unitPriceThb,
    unitCostThb,
    costUnknown,
    salesQuantity,
    availableStock,
    stockCompatible,
    horizonDays,
    quantityEvidence,
    source,
    needsRecalculation,
    envelope,
  ]);

  useEffect(() => {
    const revision = mountRevisionRef.current;
    return () => {
      setRetainedPanel("ANALYSIS", latestRef.current, revision);
    };
  }, [setRetainedPanel]);

  function invalidateDraft() {
    setDraftDirty(true);
    if (envelope) setNeedsRecalculation(true);
    invalidateEvaluation();
  }

  function loadDemo(preset: "ssd" | "discounted") {
    invalidateDraft();
    setSource("DEMO");
    setCostUnknown(false);
    setQuantityEvidence("ASSUMPTION");
    setStockCompatible(true);
    setHorizonDays("30");
    if (preset === "ssd") {
      setProductLabel("Classic Cotton T-Shirt (Synthetic Demo)");
      setUnitPriceThb("2000");
      setUnitCostThb("1300");
      setSalesQuantity("100");
      setAvailableStock("150");
    } else {
      setProductLabel("Selvedge Denim Jacket — Seasonal Promo (Synthetic Demo)");
      setUnitPriceThb("1800");
      setUnitCostThb("1300");
      setSalesQuantity("120");
      setAvailableStock("150");
    }
  }

  async function handleEvaluate(event: FormEvent) {
    event.preventDefault();
    setDraftDirty(true);

    const unitPriceSatang = parseThbToSatangString(unitPriceThb);
    if (unitPriceSatang === null || BigInt(unitPriceSatang) > 1_000_000_000_000n) {
      setValidationError(isTh ? "ราคาขายต้องเป็นจำนวนเงินบาทที่มีทศนิยมไม่เกิน 2 ตำแหน่ง" : "Unit price must be a THB amount with at most 2 decimal places.");
      return;
    }

    let unitCostSatang: string | null = null;
    if (!costUnknown) {
      unitCostSatang = parseThbToSatangString(unitCostThb);
      if (unitCostSatang === null || BigInt(unitCostSatang) > 1_000_000_000_000n) {
        setValidationError(isTh ? "ต้นทุนต้องเป็นจำนวนเงินบาทที่มีทศนิยมไม่เกิน 2 ตำแหน่ง หรือเลือกไม่ทราบต้นทุน" : "Unit cost must be a THB amount with at most 2 decimal places, or select unknown cost.");
        return;
      }
    }

    if (!/^\d+$/.test(salesQuantity.trim())) {
      setValidationError(isTh ? "จำนวนขายต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป" : "Sales quantity must be a non-negative integer.");
      return;
    }
    const qty = Number(salesQuantity.trim());
    if (!Number.isSafeInteger(qty) || qty > 1_000_000_000) {
      setValidationError(isTh ? "จำนวนขายต้องไม่เกิน 1,000,000,000 ชิ้น" : "Sales quantity must not exceed 1,000,000,000 units.");
      return;
    }

    let stockObj: { units: number; compatible: boolean } | null = null;
    if (availableStock.trim() !== "") {
      if (!/^\d+$/.test(availableStock.trim())) {
        setValidationError(isTh ? "สต็อกต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป หรือเว้นว่างเมื่อไม่ทราบ" : "Stock must be a non-negative integer, or left blank if unknown.");
        return;
      }
      const units = Number(availableStock.trim());
      if (!Number.isSafeInteger(units) || units > 1_000_000_000) {
        setValidationError(isTh ? "สต็อกต้องไม่เกิน 1,000,000,000 ชิ้น" : "Stock must not exceed 1,000,000,000 units.");
        return;
      }
      stockObj = { units, compatible: true };
    }

    if (!/^\d+$/.test(horizonDays.trim()) || Number(horizonDays.trim()) < 1 || Number(horizonDays.trim()) > 366) {
      setValidationError(isTh ? "ช่วงเวลาต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 366 วัน" : "Horizon must be an integer between 1 and 366 days.");
      return;
    }
    const horizon = Number(horizonDays.trim());

    if (quantityEvidence === "ASSUMPTION" && stockObj !== null && stockCompatible && qty > stockObj.units) {
      setValidationError(isTh ? "จำนวนขายสมมติต้องไม่เกินสต็อกที่ทำเครื่องหมายว่าสอดคล้อง" : "Assumed sales quantity must not exceed stock marked as compatible.");
      return;
    }

    await evaluate({
      analysisType: "ANALYSIS",
      context: {
        currency: "THB",
        taxBasis: "EX_VAT",
        horizonDays: horizon,
        productLabel: productLabel.trim() || null,
        source,
        quantityEvidence,
      },
      unitPriceSatang,
      unitCostSatang,
      salesQuantity: qty,
      availableStock: stockObj ? { ...stockObj, compatible: stockCompatible } : null,
    });
  }

  const analysisResult =
    envelope && envelope.resultSnapshot.analysisType === "ANALYSIS" ? envelope.resultSnapshot.result : null;
  const analysisInputSnapshot = envelope?.inputSnapshot.analysisType === "ANALYSIS" ? envelope.inputSnapshot : null;
  return (
    <div>
      <div className="mb-1.5 flex flex-wrap gap-1.5" role="group" aria-label={isTh ? "ข้อมูลตัวอย่าง" : "Sample data"}>
        <DsButton
          type="button"
          variant="secondary"
          size="sm"
          disabled={saveInFlight}
          onClick={() => loadDemo("ssd")}
          className="min-h-7 rounded px-2.5 py-0.5 text-xs"
        >
          {isTh ? "ทดลองข้อมูลสังเคราะห์: เสื้อยืดผ้าฝ้าย" : "Try synthetic demo: Cotton T-Shirt"}
        </DsButton>
        <DsButton
          type="button"
          variant="secondary"
          size="sm"
          disabled={saveInFlight}
          onClick={() => loadDemo("discounted")}
          className="min-h-7 rounded px-2.5 py-0.5 text-xs"
        >
          {isTh ? "ทดลองข้อมูลสังเคราะห์: แจ็กเก็ตยีนส์ช่วงโปรโมชัน" : "Try synthetic demo: Denim Jacket Promo"}
        </DsButton>
      </div>

      <div className="grid items-start gap-2.5 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
        <form onSubmit={handleEvaluate} className="min-w-0 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-2.5 shadow-xs lg:order-2 [@media(min-width:1024px)_and_(min-height:680px)]:sticky [@media(min-width:1024px)_and_(min-height:680px)]:top-2">
          <fieldset disabled={saveInFlight} className="m-0 min-w-0 space-y-2 border-0 p-0">
            <legend className="sr-only">{isTh ? "ข้อมูลการวิเคราะห์" : "Analysis inputs"}</legend>
            <h2 className="text-xs font-semibold text-[var(--px-ink)]">{isTh ? "ข้อมูลตั้งต้น" : "Baseline Inputs"}</h2>

            <div>
              <label htmlFor="productLabel" className="block text-xs font-medium text-[var(--px-text)]">
                {isTh ? "ชื่อสินค้า (ไม่บังคับ)" : "Product Name (optional)"}
              </label>
              <input
                id="productLabel"
                type="text"
                maxLength={120}
                value={productLabel}
                onChange={(e) => {
                  setProductLabel(e.target.value);
                  setSource("MANUAL");
                  invalidateDraft();
                }}
                placeholder={isTh ? "เช่น เสื้อยืดผ้าฝ้าย" : "e.g. Classic Cotton T-Shirt"}
                className="mt-0.5 min-h-11 w-full rounded-md border border-[var(--px-control-border)] md:min-h-0 bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-[13px] text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="unitPriceThb" className="block text-xs font-medium text-[var(--px-text)]">
                  {isTh ? "ราคาขายต่อชิ้น (บาท)" : "Unit Price (THB)"}
                </label>
                <input
                  id="unitPriceThb"
                  type="text"
                  inputMode="decimal"
                  value={unitPriceThb}
                  onChange={(e) => {
                    setUnitPriceThb(e.target.value);
                    setSource("MANUAL");
                    invalidateDraft();
                  }}
                  placeholder="2000"
                  className="mt-0.5 min-h-11 w-full rounded-md border border-[var(--px-control-border)] md:min-h-0 bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-[13px] text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-1">
                  <label htmlFor="unitCostThb" className="block text-xs font-medium text-[var(--px-text)]">
                    {isTh ? "ต้นทุน (บาท)" : "Unit Cost (THB)"}
                  </label>
                  <label className="flex items-center gap-1 text-[11px] text-[var(--px-muted)]">
                    <input
                      type="checkbox"
                      checked={costUnknown}
                      onChange={(e) => {
                        setCostUnknown(e.target.checked);
                        setSource("MANUAL");
                        invalidateDraft();
                      }}
                    />
                    {isTh ? "ไม่ทราบต้นทุน" : "Unknown cost"}
                  </label>
                </div>
                <input
                  id="unitCostThb"
                  type="text"
                  inputMode="decimal"
                  disabled={costUnknown}
                  value={costUnknown ? "" : unitCostThb}
                  onChange={(e) => {
                    setUnitCostThb(e.target.value);
                    setSource("MANUAL");
                    invalidateDraft();
                  }}
                  placeholder={costUnknown ? (isTh ? "ไม่ทราบต้นทุน" : "Unknown cost") : "1300"}
                  className="mt-0.5 min-h-11 w-full rounded-md border border-[var(--px-control-border)] md:min-h-0 bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-[13px] text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)] disabled:cursor-not-allowed disabled:opacity-55"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="salesQuantity" className="block text-xs font-medium text-[var(--px-text)]">
                  {isTh ? "จำนวนขายรวมในช่วงเวลาที่เลือก (ชิ้น)" : "Total Sales Quantity in Horizon (units)"}
                </label>
                <input
                  id="salesQuantity"
                  type="text"
                  inputMode="numeric"
                  value={salesQuantity}
                  onChange={(e) => {
                    setSalesQuantity(e.target.value);
                    setSource("MANUAL");
                    invalidateDraft();
                  }}
                  placeholder="100"
                  className="mt-0.5 min-h-11 w-full rounded-md border border-[var(--px-control-border)] md:min-h-0 bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-[13px] text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
                />
              </div>

              <div>
                <label htmlFor="availableStock" className="block text-xs font-medium text-[var(--px-text)]">
                  {isTh ? "สต็อกที่มี (ชิ้น, ไม่บังคับ)" : "Available Stock (units, optional)"}
                </label>
                <input
                  id="availableStock"
                  type="text"
                  inputMode="numeric"
                  value={availableStock}
                  onChange={(e) => {
                    setAvailableStock(e.target.value);
                    if (e.target.value.trim() === "") setStockCompatible(false);
                    setSource("MANUAL");
                    invalidateDraft();
                  }}
                  placeholder="150"
                  className="mt-0.5 min-h-11 w-full rounded-md border border-[var(--px-control-border)] md:min-h-0 bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-[13px] text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
                />
              </div>
            </div>

            <p className="text-[11px] leading-4 text-[var(--px-muted)]" data-testid="analysis-semantics-note">
              {isTh
                ? "จำนวนขายคือยอดรวมในช่วงเวลาที่เลือก ไม่ใช่ยอดต่อวัน และระบบไม่คูณจำนวนขายตามวัน ข้อมูลย้อนหลังเป็นยอดที่ผู้ใช้รายงาน: ระบบรับยอดนั้นแม้เกินสต็อกที่สอดคล้อง แต่เมื่อเกินจะไม่ทราบสต็อกคงเหลือ; เมื่อไม่เกิน ระบบคำนวณคงเหลือจากสต็อกลบยอดขาย ส่วนยอดสมมติต้องไม่เกินสต็อกที่ทำเครื่องหมายว่าสอดคล้อง สต็อกที่ไม่ทราบหรือไม่สอดคล้องจะไม่ใช้คำนวณคงเหลือ ผลลัพธ์ที่คำนวณครบไม่ได้ยืนยันว่าขายได้จริง"
                : "Sales quantity is the total over the selected horizon, not a daily rate, and is not multiplied by days. Reported historical data is accepted even if it exceeds compatible stock (remaining stock becomes unknown); otherwise remaining stock is stock minus quantity. Assumed quantity must not exceed stock marked as compatible. Unknown or incompatible stock is not used to compute remaining stock. Complete results do not guarantee actual sales."}
            </p>
            {availableStock.trim() !== "" && (
              <label className="flex items-center gap-1.5 text-[11px] text-[var(--px-muted)]">
                <input
                  id="analysisStockCompatible"
                  type="checkbox"
                  checked={stockCompatible}
                  onChange={(e) => {
                    setStockCompatible(e.target.checked);
                    setSource("MANUAL");
                    invalidateDraft();
                  }}
                />
                {isTh ? "สต็อกนี้สอดคล้องกับช่วงเวลาและจำนวนขาย" : "This stock is compatible with the horizon and sales quantity"}
              </label>
            )}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <label htmlFor="horizonDays" className="block text-xs font-medium text-[var(--px-text)]">
                  {isTh ? "ช่วงเวลาวิเคราะห์ (1–366 วัน)" : "Analysis Horizon (1–366 days)"}
                </label>
                <input
                  id="horizonDays"
                  type="text"
                  inputMode="numeric"
                  value={horizonDays}
                  onChange={(e) => {
                    setHorizonDays(e.target.value);
                    setSource("MANUAL");
                    invalidateDraft();
                  }}
                  className="mt-1 w-full rounded-lg border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] px-3 py-2.5 text-sm text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="quantityEvidence" className="block text-sm font-medium text-[var(--px-text)]">
                {isTh ? "ที่มาของจำนวนขาย" : "Quantity Evidence"}
              </label>
              <select
                id="quantityEvidence"
                value={quantityEvidence}
                onChange={(e) => {
                  setQuantityEvidence(e.target.value as "ASSUMPTION" | "REPORTED_OBSERVATION");
                  setSource("MANUAL");
                  invalidateDraft();
                }}
                className="mt-1 w-full rounded-lg border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] px-3 py-2.5 text-sm text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
              >
                <option value="ASSUMPTION">{isTh ? "สมมติฐานเพื่อจำลอง" : "Simulation Assumption"}</option>
                <option value="REPORTED_OBSERVATION">{isTh ? "ข้อมูลย้อนหลังที่ผู้ใช้รายงาน" : "User-Reported Historical Data"}</option>
              </select>
            </div>

            {errorMessage && (
              <DsNotice tone="danger" role="alert">
                {errorMessage}
              </DsNotice>
            )}

            <DsButton
              type="submit"
              disabled={loading}
              variant="primary"
              aria-busy={loading}
              className="min-h-12 w-full rounded-lg px-4 py-3 text-sm font-bold"
            >
              {loading ? (isTh ? "กำลังคำนวณ…" : "Calculating…") : (isTh ? "คำนวณผล" : "Calculate")}
            </DsButton>
          </fieldset>
        </form>

        <section
          aria-labelledby="analysis-results-title"
          aria-live="polite"
          className="scroll-mt-32 min-w-0 space-y-2.5 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-3 md:scroll-mt-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="analysis-results-title" className="text-sm font-semibold text-[var(--px-ink)]">
              {isTh ? "ผลที่คำนวณได้" : "Calculated Results"}
            </h2>
            {analysisInputSnapshot?.context.source === "DEMO" && (
              <span className="rounded-full border border-[var(--px-border)] px-2 py-0.5 text-[11px] text-[var(--px-brand-text)]">
                {isTh ? "ข้อมูลสังเคราะห์" : "Synthetic Data"}
              </span>
            )}
          </div>

          {loading ? (
            <p role="status" className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-3 text-xs text-[var(--px-text)]">
              {isTh ? "กำลังคำนวณผลจากข้อมูลล่าสุด…" : "Calculating from latest inputs…"}
            </p>
          ) : !analysisResult ? (
            <div className="rounded-lg border border-dashed border-[var(--px-border)] bg-[var(--px-surface-raised)] p-3">
              <p className="text-xs font-medium text-[var(--px-text)]">
                {needsRecalculation
                  ? (isTh ? "แก้ไขสมมติฐานแล้ว ผลเดิมถูกล้าง" : "Assumptions edited; previous result cleared")
                  : (isTh ? "ยังไม่มีผลคำนวณ" : "No calculated results yet")}
              </p>
              <p className="mt-0.5 text-xs text-[var(--px-muted)]">
                {needsRecalculation
                  ? (isTh ? "ตรวจสอบข้อมูลปัจจุบันแล้วคำนวณใหม่ก่อนบันทึก" : "Review current inputs and recalculate before saving.")
                  : (isTh ? "กรอกข้อมูลด้วยตนเองหรือเลือกตัวอย่างสังเคราะห์ แล้วคำนวณเพื่อดูผล" : "Enter inputs manually or load a synthetic demo, then calculate to view results.")}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 text-xs">
              {/* Compact 4-KPI financial summary strip */}
              <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
                <article className="min-w-0 rounded-lg border border-[var(--px-border)] border-t-2 border-t-[var(--px-profit)] bg-[var(--px-surface-raised)] p-2.5">
                  <p className="text-[11px] font-medium text-[var(--px-muted)]">{isTh ? "กำไรขั้นต้น" : "Gross Profit"}</p>
                  <p
                    className={`mt-0.5 break-words text-lg font-bold tabular-nums tracking-tight sm:text-xl ${
                      analysisResult.grossProfitSatang !== null && BigInt(analysisResult.grossProfitSatang) < 0n
                        ? "text-[var(--px-negative-text)]"
                        : "text-[var(--px-profit-text)]"
                    }`}
                    data-testid="result-gross-profit"
                  >
                    {analysisResult.grossProfitSatang !== null ? formatSatangToThb(analysisResult.grossProfitSatang) : (isTh ? "ไม่ทราบ" : "Unknown")}
                  </p>
                </article>
                <article className="min-w-0 rounded-lg border border-[var(--px-border)] border-t-2 border-t-[var(--px-active-fill)] bg-[var(--px-surface-raised)] p-2.5">
                  <p className="text-[11px] font-medium text-[var(--px-muted)]">{isTh ? "อัตรากำไรขั้นต้น" : "Gross Margin"}</p>
                  <p
                    className="mt-0.5 break-words text-lg font-bold tabular-nums tracking-tight text-[var(--px-ink)] sm:text-xl"
                    data-testid="result-gross-margin"
                  >
                    {analysisResult.grossMargin !== null ? formatRatioPercent(analysisResult.grossMargin) : (isTh ? "คำนวณไม่ได้" : "Undefined")}
                  </p>
                </article>
                <article className="min-w-0 rounded-lg border border-[var(--px-border)] border-t-2 border-t-[var(--px-revenue)] bg-[var(--px-surface-raised)] p-2.5">
                  <p className="text-[11px] font-medium text-[var(--px-muted)]">{isTh ? "รายรับ" : "Revenue"}</p>
                  <p className="mt-0.5 break-words text-lg font-bold tabular-nums tracking-tight text-[var(--px-revenue-text)] sm:text-xl" data-testid="result-revenue">
                    {formatSatangToThb(analysisResult.revenueSatang)}
                  </p>
                </article>
                <article className="min-w-0 rounded-lg border border-[var(--px-border)] border-t-2 border-t-[var(--px-cost)] bg-[var(--px-surface-raised)] p-2.5">
                  <p className="text-[11px] font-medium text-[var(--px-muted)]">{isTh ? "ต้นทุนขาย" : "COGS"}</p>
                  <p className="mt-0.5 break-words text-lg font-bold tabular-nums tracking-tight text-[var(--px-cost-text)] sm:text-xl" data-testid="result-cogs">
                    {analysisResult.cogsSatang !== null ? formatSatangToThb(analysisResult.cogsSatang) : (isTh ? "ไม่ทราบ" : "Unknown")}
                  </p>
                </article>
              </div>

              {/* Parallel financial composition + inventory balance */}
              <div className="grid items-start gap-2.5 lg:grid-cols-2">
                <FinancialCompositionBar result={analysisResult} testId="analysis-composition-bar" />
                {analysisInputSnapshot?.availableStock?.compatible && analysisInputSnapshot.availableStock.units > 0 && analysisResult.remainingStock !== null ? (
                  <InventoryBalanceBar
                    salesQuantity={analysisInputSnapshot.salesQuantity}
                    availableUnits={analysisInputSnapshot.availableStock.units}
                    remainingStock={analysisResult.remainingStock}
                    testId="analysis-inventory-balance"
                  />
                ) : (
                  <dl className="grid grid-cols-2 gap-2 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-2.5">
                    <div>
                      <dt className="text-[11px] text-[var(--px-muted)]">{isTh ? "สต็อกที่มี" : "Available Stock"}</dt>
                      <dd className="mt-0.5 font-semibold tabular-nums text-[var(--px-inventory-text)]">
                        {analysisInputSnapshot?.availableStock
                          ? isTh
                            ? `${analysisInputSnapshot.availableStock.units.toLocaleString("th-TH")} ชิ้น${analysisInputSnapshot.availableStock.compatible ? "" : " · ไม่สอดคล้อง"}`
                            : `${analysisInputSnapshot.availableStock.units.toLocaleString("en-US")} units${analysisInputSnapshot.availableStock.compatible ? "" : " · incompatible"}`
                          : (isTh ? "ไม่ระบุ" : "Not specified")}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[var(--px-muted)]">{isTh ? "สต็อกคงเหลือ" : "Remaining Stock"}</dt>
                      <dd className="mt-0.5 font-semibold tabular-nums text-[var(--px-inventory-text)]">
                        {analysisResult.remainingStock !== null
                          ? (isTh ? `${analysisResult.remainingStock.toLocaleString("th-TH")} ชิ้น` : `${analysisResult.remainingStock.toLocaleString("en-US")} units`)
                          : (isTh ? "ไม่ระบุ" : "Not specified")}
                      </dd>
                    </div>
                  </dl>
                )}
              </div>

              {/* Progressive disclosure for assumptions & limitations */}
              <details className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] px-3 py-2 text-xs text-[var(--px-muted)]">
                <summary className="cursor-pointer font-medium text-[var(--px-text)]">
                  {isTh
                    ? `สมมติฐานและข้อจำกัด (${analysisInputSnapshot?.context.horizonDays} วัน · ${analysisResult.completeness})`
                    : `Assumptions & Limitations (${analysisInputSnapshot?.context.horizonDays} days · ${analysisResult.completeness})`}
                </summary>
                <p className="mt-1.5">
                  {analysisInputSnapshot?.context.source === "DEMO"
                    ? (isTh ? "ข้อมูลสาธิตสังเคราะห์" : "Synthetic demo data")
                    : (isTh ? "ข้อมูลที่ผู้ใช้กรอก" : "User-entered data")}{" "}
                  ·{" "}
                  {analysisInputSnapshot?.context.quantityEvidence === "ASSUMPTION"
                    ? (isTh ? "จำนวนขายเป็นสมมติฐาน" : "Sales quantity is an assumption")
                    : (isTh ? "จำนวนขายเป็นข้อมูลย้อนหลังที่รายงาน" : "Sales quantity is reported historical data")}{" "}
                  · {analysisInputSnapshot?.context.horizonDays} {isTh ? "วัน" : "days"}
                </p>
                <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
                  <li>
                    {analysisInputSnapshot?.context.quantityEvidence === "ASSUMPTION"
                      ? (isTh ? "จำนวนขายเป็นสมมติฐาน ไม่ใช่การพยากรณ์" : "Sales quantity is an assumption, not a forecast.")
                      : (isTh ? "จำนวนขายเป็นข้อมูลย้อนหลังที่ผู้ใช้รายงาน ไม่ใช่การพยากรณ์" : "Sales quantity is user-reported historical data, not a forecast.")}
                  </li>
                  <li>{isTh ? "กำไรขั้นต้นไม่ใช่กำไรสุทธิ และไม่หักค่าใช้จ่ายดำเนินงานหรือภาษี" : "Gross profit is not net profit and does not deduct operating expenses or taxes."}</li>
                  <li>{isTh ? `ความครบถ้วนของข้อมูล: ${analysisResult.completeness}` : `Data completeness: ${analysisResult.completeness}`}</li>
                  {analysisResult.unavailable.map((item) => (
                    <li key={item.metric}>
                      {item.metric}: {item.reason}
                    </li>
                  ))}
                </ul>
              </details>
            </div>
          )}
          <ReportSaveControl
            envelope={envelope}
            canSave={analysisResult !== null}
            idPrefix="analysis"
            onEvaluationMismatch={(requestId) => {
              if (envelope?.requestId === requestId) invalidateDraft();
            }}
          />
        </section>
      </div>
    </div>
  );
}
