"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { EvaluationEnvelope, EvaluationInput } from "@pronexia/contracts";
import { formatRatioPercent, formatSatangInput, formatSatangToThb, parseThbToSatangString } from "../../../lib/format";
import { useEvaluationLifecycle } from "../../../hooks/useEvaluationLifecycle";
import { useDraftTransfer } from "../../../components/DraftTransfer";
import { ReportSaveControl } from "../../../components/ReportSaveControl";
import { DsButton, DsNotice } from "../../../ui";

type FormSource = "MANUAL" | "DEMO";
type AnalysisInput = Extract<EvaluationInput, { analysisType: "ANALYSIS" }>;

function chartWidthPercent(value: string, scale: string) {
  if (BigInt(scale) === 0n) return 0;
  const basisPoints = (BigInt(value) * 10_000n) / BigInt(scale);
  return Math.min(100, Number(basisPoints) / 100);
}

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
  const [stockCompatible, setStockCompatible] = useState(() => retained?.stockCompatible ?? (analysisInput?.availableStock?.compatible ?? true));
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
      <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="ข้อมูลตัวอย่าง">
        <DsButton
          type="button"
          variant="secondary"
          disabled={saveInFlight}
          onClick={() => loadDemo("ssd")}
          className="min-h-11 rounded-lg px-4 py-2"
        >
          ทดลองข้อมูลสังเคราะห์: เสื้อยืดผ้าฝ้าย
        </DsButton>
        <DsButton
          type="button"
          variant="secondary"
          disabled={saveInFlight}
          onClick={() => loadDemo("discounted")}
          className="min-h-11 rounded-lg px-4 py-2"
        >
          ทดลองข้อมูลสังเคราะห์: แจ็กเก็ตยีนส์ช่วงโปรโมชัน
        </DsButton>
      </div>

      <div className="grid items-start gap-6 md:grid-cols-2">
        <form onSubmit={handleEvaluate} className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-5 shadow-sm">
          <fieldset disabled={saveInFlight} className="m-0 min-w-0 space-y-4 border-0 p-0">
            <legend className="sr-only">ข้อมูลการวิเคราะห์</legend>
            <h2 className="text-lg font-medium text-[var(--px-ink)]">ข้อมูลตั้งต้น</h2>

            <div>
              <label htmlFor="productLabel" className="block text-sm font-medium text-[var(--px-text)]">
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
                className="mt-1 w-full rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] px-3 py-2.5 text-sm text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
              />
            </div>

            <div>
              <label htmlFor="unitPriceThb" className="block text-sm font-medium text-[var(--px-text)]">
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
                className="mt-1 w-full rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] px-3 py-2.5 text-sm text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="unitCostThb" className="block text-sm font-medium text-[var(--px-text)]">
                  ต้นทุนต่อชิ้น (บาท)
                </label>
                <label className="flex items-center gap-1.5 text-xs text-[var(--px-muted)]">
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
                className="mt-1 w-full rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] px-3 py-2.5 text-sm text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)] disabled:cursor-not-allowed disabled:opacity-55"
              />
            </div>

            <div>
              <label htmlFor="salesQuantity" className="block text-sm font-medium text-[var(--px-text)]">
                จำนวนขาย (ชิ้น)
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
                className="mt-1 w-full rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] px-3 py-2.5 text-sm text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="availableStock" className="block text-sm font-medium text-[var(--px-text)]">
                    สต็อกที่มี (ไม่บังคับ)
                  </label>
                  {availableStock.trim() !== "" && (
                    <label className="flex items-center gap-1.5 text-xs text-[var(--px-muted)]">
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
                      สต็อกสอดคล้องกับจำนวนขาย
                    </label>
                  )}
                </div>
                <input
                  id="availableStock"
                  type="text"
                  inputMode="numeric"
                  value={availableStock}
                  onChange={(e) => {
                    setAvailableStock(e.target.value);
                    if (e.target.value.trim() === "") setStockCompatible(true);
                    setSource("MANUAL");
                    invalidateDraft();
                  }}
                  placeholder="150"
                  className="mt-1 w-full rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] px-3 py-2.5 text-sm text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
                />
              </div>
              <div>
                <label htmlFor="horizonDays" className="block text-sm font-medium text-[var(--px-text)]">
                  ช่วงเวลาวิเคราะห์ (วัน)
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
          className="min-w-0 space-y-4 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface)] p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--px-forest)]">RESULT / ANALYSIS</p>
              <h2 id="analysis-results-title" className="mt-1 text-lg font-semibold text-[var(--px-ink)]">
                ผลที่คำนวณได้
              </h2>
            </div>
            {analysisInputSnapshot?.context.source === "DEMO" && (
              <span className="rounded-full border border-[var(--px-border)] px-3 py-1 text-xs text-[var(--px-forest)]">
                ข้อมูลสังเคราะห์
              </span>
            )}
          </div>

          {loading ? (
            <p role="status" className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-4 text-sm text-[var(--px-text)]">
              กำลังคำนวณผลจากข้อมูลล่าสุด…
            </p>
          ) : !analysisResult ? (
            <div className="rounded-lg border border-dashed border-[var(--px-border)] bg-[var(--px-surface-raised)] p-4">
              <p className="font-medium text-[var(--px-text)]">
                {needsRecalculation ? "แก้ไขสมมติฐานแล้ว ผลเดิมถูกล้าง" : "ยังไม่มีผลคำนวณ"}
              </p>
              <p className="mt-1 text-sm leading-6 text-[var(--px-muted)]">
                {needsRecalculation
                  ? "ตรวจสอบข้อมูลปัจจุบันแล้วคำนวณใหม่ก่อนบันทึก"
                  : "กรอกข้อมูลด้วยตนเองหรือเลือกตัวอย่างสังเคราะห์ แล้วคำนวณเพื่อดูผล"}
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-sm">
              <div className="grid gap-3 sm:grid-cols-2">
                <article className="min-w-0 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-4">
                  <p className="text-xs font-semibold text-[var(--px-muted)]">กำไรขั้นต้น</p>
                  <p
                    className={`mt-2 break-words text-3xl font-bold tabular-nums tracking-tight ${
                      analysisResult.grossProfitSatang !== null && BigInt(analysisResult.grossProfitSatang) < 0n
                        ? "text-[var(--px-negative-text)]"
                        : "text-[var(--px-profit-text)]"
                    }`}
                    data-testid="result-gross-profit"
                  >
                    {analysisResult.grossProfitSatang !== null ? formatSatangToThb(analysisResult.grossProfitSatang) : "ไม่ทราบ"}
                  </p>
                  <p className="mt-2 text-xs leading-5 text-[var(--px-muted)]">ก่อนค่าใช้จ่ายดำเนินงานและภาษี</p>
                </article>
                <article className="min-w-0 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-4">
                  <p className="text-xs font-semibold text-[var(--px-muted)]">อัตรากำไรขั้นต้น</p>
                  <p
                    className="mt-2 break-words text-3xl font-bold tabular-nums tracking-tight text-[var(--px-ink)]"
                    data-testid="result-gross-margin"
                  >
                    {analysisResult.grossMargin !== null ? formatRatioPercent(analysisResult.grossMargin) : "คำนวณไม่ได้"}
                  </p>
                  <p className="mt-2 text-xs leading-5 text-[var(--px-muted)]">แสดงอัตราส่วนที่ระบบคำนวณได้อย่างแม่นยำ</p>
                </article>
              </div>

              <dl className="grid gap-x-5 gap-y-3 rounded-xl border border-[var(--px-border)] p-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-[var(--px-muted)]">รายรับ</dt>
                  <dd className="mt-1 break-words font-semibold tabular-nums text-[var(--px-revenue-text)]" data-testid="result-revenue">
                    {formatSatangToThb(analysisResult.revenueSatang)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--px-muted)]">ต้นทุนขาย</dt>
                  <dd className="mt-1 break-words font-semibold tabular-nums text-[var(--px-cost-text)]" data-testid="result-cogs">
                    {analysisResult.cogsSatang !== null ? formatSatangToThb(analysisResult.cogsSatang) : "ไม่ทราบ"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--px-muted)]">สต็อกที่มี</dt>
                  <dd className="mt-1 break-words font-semibold tabular-nums text-[var(--px-inventory-text)]">
                    {analysisInputSnapshot?.availableStock
                      ? `${analysisInputSnapshot.availableStock.units.toLocaleString("th-TH")} ชิ้น${analysisInputSnapshot.availableStock.compatible ? "" : " · ไม่สอดคล้อง"}`
                      : "ไม่ระบุ"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--px-muted)]">สต็อกคงเหลือ</dt>
                  <dd className="mt-1 break-words font-semibold tabular-nums text-[var(--px-inventory-text)]">
                    {analysisResult.remainingStock !== null ? `${analysisResult.remainingStock.toLocaleString("th-TH")} ชิ้น` : "ไม่ระบุ"}
                  </dd>
                </div>
              </dl>

              <figure className="rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-4">
                <figcaption className="mb-3 text-sm font-semibold text-[var(--px-ink)]">รายรับเทียบต้นทุนขาย</figcaption>
                <div
                  role="img"
                  aria-label={`รายรับ ${formatSatangToThb(analysisResult.revenueSatang)}; ต้นทุนขาย ${analysisResult.cogsSatang !== null ? formatSatangToThb(analysisResult.cogsSatang) : "ไม่ทราบ"}`}
                  className="space-y-3"
                >
                  <div aria-hidden="true">
                    <div className="mb-1 flex justify-between gap-3 text-xs">
                      <span>รายรับ</span>
                      <span className="tabular-nums">{formatSatangToThb(analysisResult.revenueSatang)}</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[var(--px-canvas)]">
                      <div
                        className="h-full rounded-full bg-[var(--px-revenue)]"
                        style={{ width: `${chartWidthPercent(analysisResult.revenueSatang, analysisScale)}%` }}
                      />
                    </div>
                  </div>
                  {analysisResult.cogsSatang !== null ? (
                    <div aria-hidden="true">
                      <div className="mb-1 flex justify-between gap-3 text-xs">
                        <span>ต้นทุนขาย</span>
                        <span className="tabular-nums">{formatSatangToThb(analysisResult.cogsSatang)}</span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-[var(--px-canvas)]">
                        <div
                          className="h-full rounded-full bg-[var(--px-cost)]"
                          style={{ width: `${chartWidthPercent(analysisResult.cogsSatang, analysisScale)}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <p
                      aria-hidden="true"
                      className="rounded-md border border-dashed border-[var(--px-border)] px-3 py-2 text-xs text-[var(--px-unknown-text)]"
                    >
                      ต้นทุนขายยังไม่ทราบ · ไม่แสดงแถบค่าเป็นศูนย์
                    </p>
                  )}
                </div>
                <p className="mt-3 text-xs leading-5 text-[var(--px-muted)]">
                  แถบใช้เพื่อเทียบสัดส่วนการแสดงผลเท่านั้น ตัวเลขอ้างอิงจากผลลัพธ์เดียวกัน
                </p>
              </figure>

              <div className="rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-4 text-xs leading-5 text-[var(--px-muted)]">
                <p className="font-semibold text-[var(--px-text)]">สมมติฐานและข้อจำกัด</p>
                <p className="mt-1">
                  {analysisInputSnapshot?.context.source === "DEMO" ? "ข้อมูลสาธิตสังเคราะห์" : "ข้อมูลที่ผู้ใช้กรอก"} ·{" "}
                  {analysisInputSnapshot?.context.quantityEvidence === "ASSUMPTION"
                    ? "จำนวนขายเป็นสมมติฐาน"
                    : "จำนวนขายเป็นข้อมูลย้อนหลังที่รายงาน"}{" "}
                  · {analysisInputSnapshot?.context.horizonDays} วัน
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-4">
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
              </div>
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
