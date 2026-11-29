"use client";

import { useState } from "react";
import { formatRatioPercent, formatSatangInput, formatSatangToThb, parseThbToSatangString } from "../lib/format";
import { useEvaluationLifecycle } from "../hooks/useEvaluationLifecycle";
import { ComparisonPanel } from "./ComparisonPanel";
import { FeasibilityPanel } from "./FeasibilityPanel";
import { ReportSaveControl } from "./ReportSaveControl";
import { useDraftTransfer } from "./DraftTransfer";

type FormSource = "MANUAL" | "DEMO";
type StudioMode = "ANALYSIS" | "COMPARISON" | "FEASIBILITY";

export function DecisionStudio({ hidden = false }: { hidden?: boolean }) {
  const { pendingInput, setDraftDirty } = useDraftTransfer();
  const reusedInput = pendingInput;
  const analysisInput = pendingInput?.analysisType === "ANALYSIS" ? pendingInput : null;
  const [mode, setMode] = useState<StudioMode>(() => pendingInput?.analysisType ?? "ANALYSIS");
  const [productLabel, setProductLabel] = useState(() => pendingInput?.context.productLabel ?? "");
  const [unitPriceThb, setUnitPriceThb] = useState(() => analysisInput ? formatSatangInput(analysisInput.unitPriceSatang) : "");
  const [unitCostThb, setUnitCostThb] = useState(() => analysisInput?.unitCostSatang == null ? "" : formatSatangInput(analysisInput.unitCostSatang));
  const [costUnknown, setCostUnknown] = useState(() => analysisInput?.unitCostSatang === null);
  const [salesQuantity, setSalesQuantity] = useState(() => analysisInput ? String(analysisInput.salesQuantity) : "");
  const [availableStock, setAvailableStock] = useState(() => analysisInput ? (analysisInput.availableStock === null ? "" : String(analysisInput.availableStock.units)) : "");
  const [stockCompatible, setStockCompatible] = useState(() => analysisInput?.availableStock?.compatible ?? true);
  const [horizonDays, setHorizonDays] = useState(() => String(pendingInput?.context.horizonDays ?? 30));
  const [quantityEvidence, setQuantityEvidence] = useState<"ASSUMPTION" | "REPORTED_OBSERVATION">(() => pendingInput?.context.quantityEvidence ?? "ASSUMPTION");
  const [source, setSource] = useState<FormSource>(() => pendingInput?.context.source ?? "MANUAL");

  const { loading, envelope, errorMessage, invalidateDraft: invalidateEvaluation, setValidationError, evaluate } = useEvaluationLifecycle();

  function invalidateDraft() {
    setDraftDirty(true);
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
      setAvailableStock("120");
    } else {
      setProductLabel("Selvedge Denim Jacket — Seasonal Promo (Synthetic Demo)");
      setUnitPriceThb("1800");
      setUnitCostThb("1300");
      setSalesQuantity("120");
      setAvailableStock("120");
    }
  }

  async function handleEvaluate(event: React.FormEvent) {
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

  return (
    <main hidden={hidden} className="mx-auto max-w-4xl px-4 py-8">
      <header className="mb-6 border-b border-[#D7DCD4] pb-4">
        <h1 className="text-2xl font-semibold text-[var(--px-graphite)]">Decision Lab</h1>
        <p className="mt-1 text-sm leading-6 text-[#58635A]">
          วิเคราะห์และจำลองทางเลือกเป็นเงินบาทก่อนภาษี จำนวนขายที่สมมติใช้เพื่อทดลอง ไม่ใช่การพยากรณ์ยอดขาย
        </p>
        <nav className="mt-4 flex flex-wrap gap-2" aria-label="Simulation modes">
          {(
            [
              ["ANALYSIS", "วิเคราะห์การเงิน"],
              ["COMPARISON", "เปรียบเทียบทางเลือก"],
              ["FEASIBILITY", "ประเมินเป้าหมาย"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                if (mode !== key) {
                  setDraftDirty(true);
                  invalidateDraft();
                }
                setMode(key);
              }}
              className={`rounded px-3 py-1.5 text-sm font-medium ${
                mode === key ? "bg-[var(--px-citron)] text-[var(--px-forest)]" : "border border-[#BFC7BE] bg-white text-[#465148] hover:bg-[#F3F5F1]"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      <div hidden={mode !== "COMPARISON"}>
        <ComparisonPanel active={mode === "COMPARISON"} initialInput={reusedInput?.analysisType === "COMPARISON" ? reusedInput : undefined} />
      </div>
      <div hidden={mode !== "FEASIBILITY"}>
        <FeasibilityPanel active={mode === "FEASIBILITY"} initialInput={reusedInput?.analysisType === "FEASIBILITY" ? reusedInput : undefined} />
      </div>
      <div hidden={mode !== "ANALYSIS"}>

      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => loadDemo("ssd")}
          className="rounded border border-[#BFC7BE] bg-white px-3 py-1.5 text-sm font-medium text-[#465148] hover:bg-[#F3F5F1]"
        >
          ใช้ข้อมูลสาธิต: เสื้อยืดผ้าฝ้าย
        </button>
        <button
          type="button"
          onClick={() => loadDemo("discounted")}
          className="rounded border border-[#BFC7BE] bg-white px-3 py-1.5 text-sm font-medium text-[#465148] hover:bg-[#F3F5F1]"
        >
          ใช้ข้อมูลสาธิต: แจ็กเก็ตยีนส์ช่วงโปรโมชัน
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <form onSubmit={handleEvaluate} className="space-y-4 rounded-lg border border-[#D7DCD4] bg-white p-5 shadow-sm">
          <h2 className="text-lg font-medium text-[var(--px-graphite)]">ข้อมูลตั้งต้น</h2>

          <div>
            <label htmlFor="productLabel" className="block text-sm font-medium text-[#465148]">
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
              placeholder="e.g. Heavyweight Hoodie"
              className="mt-1 w-full rounded border border-[#BFC7BE] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="unitPriceThb" className="block text-sm font-medium text-[#465148]">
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
              className="mt-1 w-full rounded border border-[#BFC7BE] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="unitCostThb" className="block text-sm font-medium text-[#465148]">
                ต้นทุนต่อชิ้น (บาท)
              </label>
              <label className="flex items-center gap-1.5 text-xs text-[#58635A]">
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
              placeholder={costUnknown ? "Unknown" : "1300"}
              className="mt-1 w-full rounded border border-[#BFC7BE] px-3 py-2 text-sm disabled:bg-[#F3F5F1]"
            />
          </div>

          <div>
            <label htmlFor="salesQuantity" className="block text-sm font-medium text-[#465148]">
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
              className="mt-1 w-full rounded border border-[#BFC7BE] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="availableStock" className="block text-sm font-medium text-[#465148]">สต็อกที่มี (ไม่บังคับ)</label>
                {availableStock.trim() !== "" && <label className="flex items-center gap-1.5 text-xs text-[#58635A]"><input id="analysisStockCompatible" type="checkbox" checked={stockCompatible} onChange={(e) => { setStockCompatible(e.target.checked); setSource("MANUAL"); invalidateDraft(); }} />สต็อกสอดคล้องกับจำนวนขาย</label>}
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
                placeholder="120"
                className="mt-1 w-full rounded border border-[#BFC7BE] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="horizonDays" className="block text-sm font-medium text-[#465148]">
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
                className="mt-1 w-full rounded border border-[#BFC7BE] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="quantityEvidence" className="block text-sm font-medium text-[#465148]">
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
              className="mt-1 w-full rounded border border-[#BFC7BE] px-3 py-2 text-sm"
            >
              <option value="ASSUMPTION">สมมติฐานเพื่อจำลอง</option>
              <option value="REPORTED_OBSERVATION">ข้อมูลย้อนหลังที่ผู้ใช้รายงาน</option>
            </select>
          </div>

          {errorMessage && (
            <div role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {errorMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded bg-[var(--px-forest)] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D492F] disabled:opacity-50"
          >
                {loading ? "กำลังคำนวณ…" : "คำนวณผล"}
          </button>
        </form>

        <section className="space-y-4 rounded-lg border border-[#D7DCD4] bg-white p-5 shadow-sm">
          <h2 className="text-lg font-medium text-[var(--px-graphite)]">ผลทางการเงิน</h2>

          {loading ? (
            <p role="status" className="text-sm text-[#275B3C]">กำลังคำนวณผลจากข้อมูลล่าสุด…</p>
          ) : !analysisResult ? (
            <p className="text-sm text-[#647067]">กรอกข้อมูลหรือเลือกข้อมูลสาธิต แล้วกด “คำนวณผล”</p>
          ) : (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between border-b border-[#EEF0EC] pb-2">
                <span className="text-[#58635A]">รายได้</span>
                <span className="font-semibold text-[var(--px-revenue-text)]" data-testid="result-revenue">
                  {formatSatangToThb(analysisResult.revenueSatang)}
                </span>
              </div>
              <div className="flex justify-between border-b border-[#EEF0EC] pb-2">
                <span className="text-[#58635A]">ต้นทุนขาย</span>
                <span className="font-semibold text-[var(--px-cost-text)]" data-testid="result-cogs">
                  {analysisResult.cogsSatang !== null ? formatSatangToThb(analysisResult.cogsSatang) : "ไม่ทราบ"}
                </span>
              </div>
              <div className="flex justify-between border-b border-[#EEF0EC] pb-2">
                <span className="text-[#58635A]">กำไรขั้นต้น</span>
                <span className={`font-semibold ${analysisResult.grossProfitSatang !== null && BigInt(analysisResult.grossProfitSatang) < 0n ? "text-[var(--px-negative)]" : "text-[var(--px-profit-text)]"}`} data-testid="result-gross-profit">
                  {analysisResult.grossProfitSatang !== null
                    ? formatSatangToThb(analysisResult.grossProfitSatang)
                    : "ไม่ทราบ"}
                </span>
              </div>
              <div className="flex justify-between border-b border-[#EEF0EC] pb-2">
                <span className="text-[#58635A]">อัตรากำไรขั้นต้น</span>
                <span className="font-semibold text-[var(--px-graphite)]" data-testid="result-gross-margin">
                  {analysisResult.grossMargin !== null
                    ? formatRatioPercent(analysisResult.grossMargin)
                    : "คำนวณไม่ได้"}
                </span>
              </div>
              <div className="flex justify-between border-b border-[#EEF0EC] pb-2">
                <span className="text-[#58635A]">สต็อกคงเหลือ</span>
                <span className="font-medium text-[var(--px-inventory)]">
                  {analysisResult.remainingStock !== null ? `${analysisResult.remainingStock.toLocaleString("th-TH")} ชิ้น` : "ไม่ระบุ"}
                </span>
              </div>

              <div className="rounded bg-[#F7F8F5] p-3 text-xs text-[#58635A]">
                <p className="font-medium text-[#465148]">สมมติฐานและข้อจำกัด</p>
                <p className="mt-1">{envelope?.inputSnapshot.context.source === "DEMO" ? "ข้อมูลสาธิตสังเคราะห์" : "ข้อมูลที่ผู้ใช้กรอก"} · {envelope?.inputSnapshot.context.quantityEvidence === "ASSUMPTION" ? "จำนวนขายเป็นสมมติฐาน" : "จำนวนขายเป็นข้อมูลย้อนหลังที่รายงาน"} · {envelope?.inputSnapshot.context.horizonDays} วัน</p>
                <ul className="mt-1 list-disc space-y-1 pl-4">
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
          <ReportSaveControl envelope={envelope} canSave={analysisResult !== null} idPrefix="analysis" />
        </section>
      </div>
      </div>
    </main>
  );
}
