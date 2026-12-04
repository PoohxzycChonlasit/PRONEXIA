"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { EvaluationEnvelope, EvaluationInput } from "@pronexia/contracts";
import { formatRatioPercent, formatSatangInput, formatSatangToThb, parseThbToSatangString } from "../../../lib/format";
import { useEvaluationLifecycle } from "../../../hooks/useEvaluationLifecycle";
import { useDraftTransfer } from "../../../components/DraftTransfer";
import { ReportSaveControl } from "../../../components/ReportSaveControl";
import { DsButton, DsNotice } from "../../../ui";
import { FinancialCompositionBar, InventoryBalanceBar } from "../../../components/ds/FinancialCharts";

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
      setValidationError("ราคาขายต้องเป็นจำนวนเงินบาทที่มีทศนิยมไม่เกิน 2 ตำแหน่ง");
      return;
    }

    let unitCostSatang: string | null = null;
    if (!costUnknown) {
      unitCostSatang = parseThbToSatangString(unitCostThb);
      if (unitCostSatang === null || BigInt(unitCostSatang) > 1_000_000_000_000n) {
        setValidationError("ต้นทุนต้องเป็นจำนวนเงินบาทที่มีทศนิยมไม่เกิน 2 ตำแหน่ง หรือเลือกไม่ทราบต้นทุน");
        return;
      }
    }

    if (!/^\d+$/.test(salesQuantity.trim())) {
      setValidationError("จำนวนขายต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป");
      return;
    }
    const qty = Number(salesQuantity.trim());
    if (!Number.isSafeInteger(qty) || qty > 1_000_000_000) {
      setValidationError("จำนวนขายต้องไม่เกิน 1,000,000,000 ชิ้น");
      return;
    }

    let stockObj: { units: number; compatible: boolean } | null = null;
    if (availableStock.trim() !== "") {
      if (!/^\d+$/.test(availableStock.trim())) {
        setValidationError("สต็อกต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป หรือเว้นว่างเมื่อไม่ทราบ");
        return;
      }
      const units = Number(availableStock.trim());
      if (!Number.isSafeInteger(units) || units > 1_000_000_000) {
        setValidationError("สต็อกต้องไม่เกิน 1,000,000,000 ชิ้น");
        return;
      }
      stockObj = { units, compatible: true };
    }

    if (!/^\d+$/.test(horizonDays.trim()) || Number(horizonDays.trim()) < 1 || Number(horizonDays.trim()) > 366) {
      setValidationError("ช่วงเวลาต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 366 วัน");
      return;
    }
    const horizon = Number(horizonDays.trim());

    if (quantityEvidence === "ASSUMPTION" && stockObj !== null && stockCompatible && qty > stockObj.units) {
      setValidationError("จำนวนขายสมมติต้องไม่เกินสต็อกที่ทำเครื่องหมายว่าสอดคล้อง");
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
  const analysisScale =
    analysisResult?.cogsSatang !== null &&
    analysisResult?.cogsSatang !== undefined &&
    BigInt(analysisResult.cogsSatang) > BigInt(analysisResult.revenueSatang)
      ? analysisResult.cogsSatang
      : analysisResult?.revenueSatang ?? "0";

  return (
    <div>
      <div className="mb-1.5 flex flex-wrap gap-1.5" role="group" aria-label="ข้อมูลตัวอย่าง">
        <DsButton
          type="button"
          variant="secondary"
          size="sm"
          disabled={saveInFlight}
          onClick={() => loadDemo("ssd")}
          className="min-h-7 rounded px-2.5 py-0.5 text-xs"
        >
          ทดลองข้อมูลสังเคราะห์: เสื้อยืดผ้าฝ้าย
        </DsButton>
        <DsButton
          type="button"
          variant="secondary"
          size="sm"
          disabled={saveInFlight}
          onClick={() => loadDemo("discounted")}
          className="min-h-7 rounded px-2.5 py-0.5 text-xs"
        >
          ทดลองข้อมูลสังเคราะห์: แจ็กเก็ตยีนส์ช่วงโปรโมชัน
        </DsButton>
      </div>

      <div className="grid items-start gap-2.5 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
        <form onSubmit={handleEvaluate} className="min-w-0 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-2.5 shadow-xs lg:order-2 [@media(min-width:1024px)_and_(min-height:680px)]:sticky [@media(min-width:1024px)_and_(min-height:680px)]:top-2">
          <fieldset disabled={saveInFlight} className="m-0 min-w-0 space-y-2 border-0 p-0">
            <legend className="sr-only">ข้อมูลการวิเคราะห์</legend>
            <h2 className="text-xs font-semibold text-[var(--px-ink)]">ข้อมูลตั้งต้น</h2>

            <div>
              <label htmlFor="productLabel" className="block text-xs font-medium text-[var(--px-text)]">
                ชื่อสินค้า (ไม่บังคับ)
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
                placeholder="เช่น เสื้อยืดผ้าฝ้าย"
                className="mt-0.5 min-h-11 w-full rounded-md border border-[var(--px-border)] md:min-h-0 bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-[13px] text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="unitPriceThb" className="block text-xs font-medium text-[var(--px-text)]">
                  ราคาขายต่อชิ้น (บาท)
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
                  className="mt-0.5 min-h-11 w-full rounded-md border border-[var(--px-border)] md:min-h-0 bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-[13px] text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-1">
                  <label htmlFor="unitCostThb" className="block text-xs font-medium text-[var(--px-text)]">
                    ต้นทุน (บาท)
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
                    ไม่ทราบต้นทุน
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
                  placeholder={costUnknown ? "ไม่ทราบต้นทุน" : "1300"}
                  className="mt-0.5 min-h-11 w-full rounded-md border border-[var(--px-border)] md:min-h-0 bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-[13px] text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)] disabled:cursor-not-allowed disabled:opacity-55"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="salesQuantity" className="block text-xs font-medium text-[var(--px-text)]">
                  จำนวนขายรวมในช่วงเวลาที่เลือก (ชิ้น)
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
                  className="mt-0.5 min-h-11 w-full rounded-md border border-[var(--px-border)] md:min-h-0 bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-[13px] text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
                />
              </div>

              <div>
                <label htmlFor="availableStock" className="block text-xs font-medium text-[var(--px-text)]">
                  สต็อกที่มี (ชิ้น, ไม่บังคับ)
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
                  className="mt-0.5 min-h-11 w-full rounded-md border border-[var(--px-border)] md:min-h-0 bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-[13px] text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
                />
              </div>
            </div>

            <p className="text-[11px] leading-4 text-[var(--px-muted)]" data-testid="analysis-semantics-note">จำนวนขายคือยอดรวมในช่วงเวลาที่เลือก ไม่ใช่ยอดต่อวัน และระบบไม่คูณจำนวนขายตามวัน ข้อมูลย้อนหลังเป็นยอดที่ผู้ใช้รายงาน: ระบบรับยอดนั้นแม้เกินสต็อกที่สอดคล้อง แต่เมื่อเกินจะไม่ทราบสต็อกคงเหลือ; เมื่อไม่เกิน ระบบคำนวณคงเหลือจากสต็อกลบยอดขาย ส่วนยอดสมมติต้องไม่เกินสต็อกที่ทำเครื่องหมายว่าสอดคล้อง สต็อกที่ไม่ทราบหรือไม่สอดคล้องจะไม่ใช้คำนวณคงเหลือ ผลลัพธ์ที่คำนวณครบไม่ได้ยืนยันว่าขายได้จริง</p>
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
                สต็อกนี้สอดคล้องกับช่วงเวลาและจำนวนขาย
              </label>
            )}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <label htmlFor="horizonDays" className="block text-xs font-medium text-[var(--px-text)]">
                  ช่วงเวลาวิเคราะห์ (1–366 วัน)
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
                  className="mt-1 w-full rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] px-3 py-2.5 text-sm text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="quantityEvidence" className="block text-sm font-medium text-[var(--px-text)]">
                ที่มาของจำนวนขาย
              </label>
              <select
                id="quantityEvidence"
                value={quantityEvidence}
                onChange={(e) => {
                  setQuantityEvidence(e.target.value as "ASSUMPTION" | "REPORTED_OBSERVATION");
                  setSource("MANUAL");
                  invalidateDraft();
                }}
                className="mt-1 w-full rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] px-3 py-2.5 text-sm text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
              >
                <option value="ASSUMPTION">สมมติฐานเพื่อจำลอง</option>
                <option value="REPORTED_OBSERVATION">ข้อมูลย้อนหลังที่ผู้ใช้รายงาน</option>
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
              variant="citron"
              aria-busy={loading}
              className="min-h-12 w-full rounded-lg px-4 py-3 text-sm font-bold"
            >
              {loading ? "กำลังคำนวณ…" : "คำนวณผล"}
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
              ผลที่คำนวณได้
            </h2>
            {analysisInputSnapshot?.context.source === "DEMO" && (
              <span className="rounded-full border border-[var(--px-border)] px-2 py-0.5 text-[11px] text-[var(--px-forest)]">
                ข้อมูลสังเคราะห์
              </span>
            )}
          </div>

          {loading ? (
            <p role="status" className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-3 text-xs text-[var(--px-text)]">
              กำลังคำนวณผลจากข้อมูลล่าสุด…
            </p>
          ) : !analysisResult ? (
            <div className="rounded-lg border border-dashed border-[var(--px-border)] bg-[var(--px-surface-raised)] p-3">
              <p className="text-xs font-medium text-[var(--px-text)]">
                {needsRecalculation ? "แก้ไขสมมติฐานแล้ว ผลเดิมถูกล้าง" : "ยังไม่มีผลคำนวณ"}
              </p>
              <p className="mt-0.5 text-xs text-[var(--px-muted)]">
                {needsRecalculation
                  ? "ตรวจสอบข้อมูลปัจจุบันแล้วคำนวณใหม่ก่อนบันทึก"
                  : "กรอกข้อมูลด้วยตนเองหรือเลือกตัวอย่างสังเคราะห์ แล้วคำนวณเพื่อดูผล"}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 text-xs">
              {/* Compact 4-KPI financial summary strip */}
              <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
                <article className="min-w-0 rounded-lg border border-[var(--px-border)] border-t-2 border-t-[var(--px-profit)] bg-[var(--px-surface-raised)] p-2.5">
                  <p className="text-[11px] font-medium text-[var(--px-muted)]">กำไรขั้นต้น</p>
                  <p
                    className={`mt-0.5 break-words text-lg font-bold tabular-nums tracking-tight sm:text-xl ${
                      analysisResult.grossProfitSatang !== null && BigInt(analysisResult.grossProfitSatang) < 0n
                        ? "text-[var(--px-negative-text)]"
                        : "text-[var(--px-profit-text)]"
                    }`}
                    data-testid="result-gross-profit"
                  >
                    {analysisResult.grossProfitSatang !== null ? formatSatangToThb(analysisResult.grossProfitSatang) : "ไม่ทราบ"}
                  </p>
                </article>
                <article className="min-w-0 rounded-lg border border-[var(--px-border)] border-t-2 border-t-[var(--px-citron)] bg-[var(--px-surface-raised)] p-2.5">
                  <p className="text-[11px] font-medium text-[var(--px-muted)]">อัตรากำไรขั้นต้น</p>
                  <p
                    className="mt-0.5 break-words text-lg font-bold tabular-nums tracking-tight text-[var(--px-ink)] sm:text-xl"
                    data-testid="result-gross-margin"
                  >
                    {analysisResult.grossMargin !== null ? formatRatioPercent(analysisResult.grossMargin) : "คำนวณไม่ได้"}
                  </p>
                </article>
                <article className="min-w-0 rounded-lg border border-[var(--px-border)] border-t-2 border-t-[var(--px-revenue)] bg-[var(--px-surface-raised)] p-2.5">
                  <p className="text-[11px] font-medium text-[var(--px-muted)]">รายรับ</p>
                  <p className="mt-0.5 break-words text-lg font-bold tabular-nums tracking-tight text-[var(--px-revenue-text)] sm:text-xl" data-testid="result-revenue">
                    {formatSatangToThb(analysisResult.revenueSatang)}
                  </p>
                </article>
                <article className="min-w-0 rounded-lg border border-[var(--px-border)] border-t-2 border-t-[var(--px-cost)] bg-[var(--px-surface-raised)] p-2.5">
                  <p className="text-[11px] font-medium text-[var(--px-muted)]">ต้นทุนขาย</p>
                  <p className="mt-0.5 break-words text-lg font-bold tabular-nums tracking-tight text-[var(--px-cost-text)] sm:text-xl" data-testid="result-cogs">
                    {analysisResult.cogsSatang !== null ? formatSatangToThb(analysisResult.cogsSatang) : "ไม่ทราบ"}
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
                      <dt className="text-[11px] text-[var(--px-muted)]">สต็อกที่มี</dt>
                      <dd className="mt-0.5 font-semibold tabular-nums text-[var(--px-inventory-text)]">
                        {analysisInputSnapshot?.availableStock
                          ? `${analysisInputSnapshot.availableStock.units.toLocaleString("th-TH")} ชิ้น${analysisInputSnapshot.availableStock.compatible ? "" : " · ไม่สอดคล้อง"}`
                          : "ไม่ระบุ"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[var(--px-muted)]">สต็อกคงเหลือ</dt>
                      <dd className="mt-0.5 font-semibold tabular-nums text-[var(--px-inventory-text)]">
                        {analysisResult.remainingStock !== null ? `${analysisResult.remainingStock.toLocaleString("th-TH")} ชิ้น` : "ไม่ระบุ"}
                      </dd>
                    </div>
                  </dl>
                )}
              </div>

              {/* Progressive disclosure for assumptions & limitations */}
              <details className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] px-3 py-2 text-xs text-[var(--px-muted)]">
                <summary className="cursor-pointer font-medium text-[var(--px-text)]">
                  สมมติฐานและข้อจำกัด ({analysisInputSnapshot?.context.horizonDays} วัน · {analysisResult.completeness})
                </summary>
                <p className="mt-1.5">
                  {analysisInputSnapshot?.context.source === "DEMO" ? "ข้อมูลสาธิตสังเคราะห์" : "ข้อมูลที่ผู้ใช้กรอก"} ·{" "}
                  {analysisInputSnapshot?.context.quantityEvidence === "ASSUMPTION"
                    ? "จำนวนขายเป็นสมมติฐาน"
                    : "จำนวนขายเป็นข้อมูลย้อนหลังที่รายงาน"}{" "}
                  · {analysisInputSnapshot?.context.horizonDays} วัน
                </p>
                <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
                  <li>
                    {analysisInputSnapshot?.context.quantityEvidence === "ASSUMPTION"
                      ? "จำนวนขายเป็นสมมติฐาน ไม่ใช่การพยากรณ์"
                      : "จำนวนขายเป็นข้อมูลย้อนหลังที่ผู้ใช้รายงาน ไม่ใช่การพยากรณ์"}
                  </li>
                  <li>กำไรขั้นต้นไม่ใช่กำไรสุทธิ และไม่หักค่าใช้จ่ายดำเนินงานหรือภาษี</li>
                  <li>ความครบถ้วนของข้อมูล: {analysisResult.completeness}</li>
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
