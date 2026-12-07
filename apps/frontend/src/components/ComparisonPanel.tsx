"use client";

import { useEffect, useRef, useState } from "react";
import type { ComparisonInput, EvaluationEnvelope } from "@pronexia/contracts";
import { formatExactPercentagePoints, formatPercentagePoints, formatRatioPercent, formatSatangInput, formatSatangToThb, parseThbToSatangString } from "../lib/format";
import { useEvaluationLifecycle } from "../hooks/useEvaluationLifecycle";
import { ReportSaveControl } from "./ReportSaveControl";
import { useDraftTransfer } from "./DraftTransfer";
import { ComparisonVarianceChart } from "./ds/FinancialCharts";
import { DsButton, DsInput } from "../ui";
import { useAppLocale } from "../lib/app-locale";

type Draft = {
  basePrice: string; baseCost: string; baseQty: string; baseStock: string;
  scenPrice: string; scenCost: string; scenQty: string; scenStock: string;
};
const INITIAL: Draft = { basePrice: "2000", baseCost: "1300", baseQty: "100", baseStock: "150", scenPrice: "1800", scenCost: "1300", scenQty: "120", scenStock: "150" };
const EMPTY: Draft = { basePrice: "", baseCost: "", baseQty: "", baseStock: "", scenPrice: "", scenCost: "", scenQty: "", scenStock: "" };
const MAX_MONEY = 1_000_000_000_000n;

function TextField({ id, label, value, onChange, hint, maxLength }: { id: string; label: string; value: string; onChange: (value: string) => void; hint?: string; maxLength?: number }) {
  return <DsInput id={id} name={id} label={label} type="text" inputMode="decimal" autoComplete="off" spellCheck={false} value={value} onChange={(event) => onChange(event.target.value)} maxLength={maxLength} hint={hint} className="mt-0.5 rounded bg-[var(--px-surface-raised)] py-1 text-[13px] md:h-7" />;
}

function parseStock(value: string, compatible: boolean): { units: number; compatible: boolean } | null | undefined {
  if (!value.trim()) return null;
  if (!/^\d+$/.test(value.trim())) return undefined;
  const units = Number(value.trim());
  return Number.isSafeInteger(units) && units <= 1_000_000_000 ? { units, compatible } : undefined;
}

interface RetainedComparisonState {
  draft: Draft;
  baseStockCompatible: boolean;
  scenarioStockCompatible: boolean;
  pricingType: "DIRECT" | "DISCOUNT_BPS";
  discountPct: string;
  horizonDays: string;
  quantityEvidence: "ASSUMPTION" | "REPORTED_OBSERVATION";
  source: "MANUAL" | "DEMO";
  productLabel: string;
  envelope: EvaluationEnvelope | null;
}

export function ComparisonPanel({ initialInput, active = true }: { initialInput?: ComparisonInput; active?: boolean }) {
  const { isTh } = useAppLocale();
  const { setDraftDirty, pendingSave, transferRevision, getRetainedPanel, setRetainedPanel } = useDraftTransfer();
  const saveInFlight = pendingSave?.status === "SAVING";
  const retained = getRetainedPanel<RetainedComparisonState>("COMPARISON");
  const mountRevisionRef = useRef(transferRevision);

  const [draft, setDraft] = useState<Draft>(() => retained?.draft ?? (initialInput ? {
    basePrice: formatSatangInput(initialInput.baseline.unitPriceSatang),
    baseCost: initialInput.baseline.unitCostSatang === null ? "" : formatSatangInput(initialInput.baseline.unitCostSatang),
    baseQty: String(initialInput.baseline.salesQuantity),
    baseStock: initialInput.baseline.availableStock === null ? "" : String(initialInput.baseline.availableStock.units),
    scenPrice: initialInput.scenario.pricing.type === "DIRECT" ? formatSatangInput(initialInput.scenario.pricing.unitPriceSatang) : "",
    scenCost: initialInput.scenario.unitCostSatang === null ? "" : formatSatangInput(initialInput.scenario.unitCostSatang),
    scenQty: String(initialInput.scenario.salesQuantity),
    scenStock: initialInput.scenario.availableStock === null ? "" : String(initialInput.scenario.availableStock.units),
  } : EMPTY));
  const [baseStockCompatible, setBaseStockCompatible] = useState(() => retained?.baseStockCompatible ?? (initialInput?.baseline.availableStock?.compatible ?? false));
  const [scenarioStockCompatible, setScenarioStockCompatible] = useState(() => retained?.scenarioStockCompatible ?? (initialInput?.scenario.availableStock?.compatible ?? false));
  const [pricingType, setPricingType] = useState<"DIRECT" | "DISCOUNT_BPS">(() => retained?.pricingType ?? (initialInput?.scenario.pricing.type ?? "DIRECT"));
  const [discountPct, setDiscountPct] = useState(() => retained?.discountPct ?? (initialInput?.scenario.pricing.type === "DISCOUNT_BPS" ? (initialInput.scenario.pricing.basisPoints / 100).toFixed(2).replace(/\.?0+$/, "") : ""));
  const [horizonDays, setHorizonDays] = useState(() => retained?.horizonDays ?? String(initialInput?.context.horizonDays ?? 30));
  const [quantityEvidence, setQuantityEvidence] = useState<"ASSUMPTION" | "REPORTED_OBSERVATION">(() => retained?.quantityEvidence ?? (initialInput?.context.quantityEvidence ?? "ASSUMPTION"));
  const [source, setSource] = useState<"MANUAL" | "DEMO">(() => retained?.source ?? (initialInput?.context.source ?? "MANUAL"));
  const [productLabel, setProductLabel] = useState(() => retained?.productLabel ?? (initialInput?.context.productLabel ?? ""));
  const { loading, envelope, errorMessage, invalidateDraft: invalidateEvaluation, setValidationError, evaluate } = useEvaluationLifecycle(retained?.envelope);

  const latestRef = useRef<RetainedComparisonState>({
    draft, baseStockCompatible, scenarioStockCompatible, pricingType, discountPct, horizonDays, quantityEvidence, source, productLabel, envelope,
  });
  useEffect(() => {
    latestRef.current = { draft, baseStockCompatible, scenarioStockCompatible, pricingType, discountPct, horizonDays, quantityEvidence, source, productLabel, envelope };
  }, [draft, baseStockCompatible, scenarioStockCompatible, pricingType, discountPct, horizonDays, quantityEvidence, source, productLabel, envelope]);
  useEffect(() => {
    const revision = mountRevisionRef.current;
    return () => { setRetainedPanel("COMPARISON", latestRef.current, revision); };
  }, [setRetainedPanel]);

  function invalidatePending() { setSource("MANUAL"); setDraftDirty(true); invalidateEvaluation(); }

  useEffect(() => { if (!active) invalidateEvaluation(); }, [active, invalidateEvaluation]);

  function loadSsdComparisonDemo() {
    if (saveInFlight) return;
    invalidatePending();
    setSource("DEMO");
    setProductLabel(isTh ? "เสื้อยืดผ้าฝ้าย — ข้อมูลสาธิต" : "Classic Cotton T-Shirt — Demo");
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
    if (saveInFlight) return;
    setDraftDirty(true);
    const basePrice = parseThbToSatangString(draft.basePrice);
    const baseCost = draft.baseCost.trim() === "" ? null : parseThbToSatangString(draft.baseCost);
    const scenCost = draft.scenCost.trim() === "" ? null : parseThbToSatangString(draft.scenCost);
    if (basePrice === null || BigInt(basePrice) > MAX_MONEY || (baseCost !== null && BigInt(baseCost) > MAX_MONEY) || (draft.baseCost.trim() !== "" && baseCost === null) || (draft.scenCost.trim() !== "" && (scenCost === null || BigInt(scenCost) > MAX_MONEY))) {
      setValidationError(isTh ? "กรุณาตรวจสอบราคาขายและต้นทุน ต้องเป็นจำนวนเงิน 0–10,000,000,000 บาท ทศนิยมไม่เกิน 2 ตำแหน่ง" : "Please check unit prices and costs: must be 0–10,000,000,000 THB with at most 2 decimal places."); return;
    }
    if (!/^\d+$/.test(draft.baseQty.trim()) || !/^\d+$/.test(draft.scenQty.trim())) { setValidationError(isTh ? "จำนวนขายต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป" : "Sales quantity must be a non-negative integer."); return; }
    const baseQty = Number(draft.baseQty.trim()); const scenQty = Number(draft.scenQty.trim());
    if (![baseQty, scenQty].every((quantity) => Number.isSafeInteger(quantity) && quantity <= 1_000_000_000)) { setValidationError(isTh ? "จำนวนขายต้องไม่เกิน 1,000,000,000 ชิ้น" : "Sales quantity must not exceed 1,000,000,000 units."); return; }
    const baseStock = parseStock(draft.baseStock, baseStockCompatible); const scenStock = parseStock(draft.scenStock, scenarioStockCompatible);
    if (baseStock === undefined || scenStock === undefined) { setValidationError(isTh ? "สต็อกต้องเป็นจำนวนเต็มไม่เกิน 1,000,000,000 ชิ้น หรือเว้นว่างเมื่อไม่ทราบ" : "Stock must be an integer up to 1,000,000,000 units, or left blank if unknown."); return; }

    let pricing: ComparisonInput["scenario"]["pricing"];
    if (pricingType === "DIRECT") {
      const scenPrice = parseThbToSatangString(draft.scenPrice);
      if (scenPrice === null || BigInt(scenPrice) > MAX_MONEY) { setValidationError(isTh ? "ราคาทางเลือกต้องอยู่ระหว่าง 0–10,000,000,000 บาท และมีทศนิยมไม่เกิน 2 ตำแหน่ง" : "Scenario price must be between 0–10,000,000,000 THB with at most 2 decimal places."); return; }
      pricing = { type: "DIRECT", unitPriceSatang: scenPrice };
    } else {
      const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(discountPct.trim());
      if (!match) { setValidationError(isTh ? "ส่วนลดต้องเป็น 0–100% และมีทศนิยมไม่เกิน 2 ตำแหน่ง" : "Discount must be 0–100% with at most 2 decimal places."); return; }
      const basisPoints = BigInt(match[1]) * 100n + BigInt((match[2] ?? "").padEnd(2, "0"));
      if (basisPoints > 10_000n) { setValidationError(isTh ? "ส่วนลดต้องอยู่ระหว่าง 0 ถึง 100%" : "Discount must be between 0% and 100%."); return; }
      pricing = { type: "DISCOUNT_BPS", basisPoints: Number(basisPoints) };
    }
    if (!/^\d+$/.test(horizonDays.trim()) || Number(horizonDays.trim()) < 1 || Number(horizonDays.trim()) > 366) { setValidationError(isTh ? "ช่วงเวลาต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 366 วัน" : "Horizon must be an integer between 1 and 366 days."); return; }
    const parsedHorizon = Number(horizonDays.trim());
    if (quantityEvidence === "ASSUMPTION" && ((baseStock?.compatible === true && baseQty > baseStock.units) || (scenStock?.compatible === true && scenQty > scenStock.units))) { setValidationError(isTh ? "จำนวนขายสมมติของแต่ละฝั่งต้องไม่เกินสต็อกที่ทำเครื่องหมายว่าสอดคล้อง" : "Assumed sales quantity on each side must not exceed stock marked as compatible."); return; }

    await evaluate({
      analysisType: "COMPARISON",
      context: { currency: "THB", taxBasis: "EX_VAT", horizonDays: parsedHorizon, productLabel: productLabel.trim() || null, source, quantityEvidence },
      baseline: { unitPriceSatang: basePrice, unitCostSatang: baseCost, salesQuantity: baseQty, availableStock: baseStock },
      scenario: { pricing, unitCostSatang: scenCost, salesQuantity: scenQty, availableStock: scenStock },
    });
  }

  const comp = envelope?.resultSnapshot.analysisType === "COMPARISON" ? envelope.resultSnapshot : null;
  const edit = (key: keyof Draft, value: string) => {
    setDraft((current) => ({ ...current, [key]: value }));
    if (value.trim() === "" && key === "baseStock") setBaseStockCompatible(false);
    if (value.trim() === "" && key === "scenStock") setScenarioStockCompatible(false);
    invalidatePending();
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-[var(--px-muted)]">{isTh ? "ล็อกข้อมูลฐานไว้ แล้วปรับหนึ่งทางเลือกเพื่อเทียบผล" : "Lock your baseline, then adjust one scenario to compare outcomes."}</p><DsButton type="button" variant="secondary" size="sm" disabled={saveInFlight} onClick={loadSsdComparisonDemo} className="min-h-7 rounded px-2.5 py-0.5 text-xs">{isTh ? "ใส่ข้อมูลสาธิต" : "Load Demo"}</DsButton></div>
      <div className="grid min-w-0 items-start gap-2.5 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
      <form onSubmit={handleCompare} className="min-w-0 space-y-2 lg:order-2 [@media(min-width:1024px)_and_(min-height:680px)]:sticky [@media(min-width:1024px)_and_(min-height:680px)]:top-2">
        <fieldset disabled={saveInFlight} className="m-0 min-w-0 space-y-2 border-0 p-0">
          <legend className="sr-only">{isTh ? "ข้อมูลการเปรียบเทียบ" : "Comparison inputs"}</legend>
        <fieldset className="space-y-1.5 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-2.5"><legend className="px-1 text-xs font-semibold text-[var(--px-ink)]">{isTh ? "ข้อมูลฐาน" : "Baseline"}</legend>
          <div className="grid grid-cols-2 gap-2">
            <TextField id="basePrice" label={isTh ? "ราคาขาย (บาท)" : "Unit Price (THB)"} value={draft.basePrice} onChange={(value) => edit("basePrice", value)} />
            <TextField id="baseCost" label={isTh ? "ต้นทุน (เว้นว่างได้)" : "Unit Cost (optional)"} value={draft.baseCost} onChange={(value) => edit("baseCost", value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <TextField id="baseQty" label={isTh ? "จำนวนขายรวมในช่วงเวลาที่เลือก (ชิ้น)" : "Total Sales Quantity (units)"} value={draft.baseQty} onChange={(value) => edit("baseQty", value)} />
            <div>
              <TextField id="baseStock" label={isTh ? "สต็อก (ชิ้น)" : "Stock (units)"} value={draft.baseStock} onChange={(value) => edit("baseStock", value)} />
              {draft.baseStock.trim() !== "" && <label className="mt-1 flex items-center gap-1.5 text-[11px] text-[var(--px-muted)]"><input type="checkbox" checked={baseStockCompatible} onChange={(event) => { setBaseStockCompatible(event.target.checked); invalidatePending(); }} />{isTh ? "สต็อกฐานสอดคล้องกับช่วงเวลา" : "Baseline stock compatible with horizon"}</label>}
            </div>
          </div>
        </fieldset>
        <fieldset className="space-y-2 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-3"><legend className="px-1 text-xs font-semibold text-[var(--px-ink)]">{isTh ? "ทางเลือก" : "Scenario"}</legend>
          <div className="flex flex-wrap gap-3 text-xs"><label className="flex items-center gap-1.5"><input type="radio" checked={pricingType === "DIRECT"} onChange={() => { setPricingType("DIRECT"); invalidatePending(); }} />{isTh ? "กำหนดราคาเอง" : "Direct price"}</label><label className="flex items-center gap-1.5"><input type="radio" checked={pricingType === "DISCOUNT_BPS"} onChange={() => { setPricingType("DISCOUNT_BPS"); invalidatePending(); }} />{isTh ? "กำหนดส่วนลด" : "Discount %"}</label></div>
          <div className="grid grid-cols-2 gap-2">
            {pricingType === "DIRECT" ? <TextField id="scenPrice" label={isTh ? "ราคาทางเลือก (บาท)" : "Scenario Price (THB)"} value={draft.scenPrice} onChange={(value) => edit("scenPrice", value)} /> : <TextField id="discountPct" label={isTh ? "ส่วนลด (%)" : "Discount (%)"} value={discountPct} onChange={(value) => { setDiscountPct(value); invalidatePending(); }} hint={isTh ? "ทศนิยมไม่เกิน 2 ตำแหน่ง" : "Up to 2 decimal places"} />}
            <TextField id="scenCost" label={isTh ? "ต้นทุน (เว้นว่างได้)" : "Unit Cost (optional)"} value={draft.scenCost} onChange={(value) => edit("scenCost", value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <TextField id="scenQty" label={isTh ? "จำนวนขายรวมในช่วงเวลาที่เลือก (ชิ้น)" : "Total Sales Quantity (units)"} value={draft.scenQty} onChange={(value) => edit("scenQty", value)} />
            <div>
              <TextField id="scenStock" label={isTh ? "สต็อก (ชิ้น)" : "Stock (units)"} value={draft.scenStock} onChange={(value) => edit("scenStock", value)} />
              {draft.scenStock.trim() !== "" && <label className="mt-1 flex items-center gap-1.5 text-[11px] text-[var(--px-muted)]"><input type="checkbox" checked={scenarioStockCompatible} onChange={(event) => { setScenarioStockCompatible(event.target.checked); invalidatePending(); }} />{isTh ? "สต็อกทางเลือกสอดคล้องกับช่วงเวลา" : "Scenario stock compatible with horizon"}</label>}
            </div>
          </div>
        </fieldset>
        <details className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] px-3 py-2">
          <summary className="cursor-pointer text-xs font-medium text-[var(--px-muted)] hover:text-[var(--px-ink)]">{isTh ? "บริบทเพิ่มเติม (ช่วงเวลา · ชื่อสินค้า · ที่มาจำนวนขาย)" : "Additional Context (Horizon · Product · Quantity Evidence)"}</summary>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <p className="text-[11px] leading-4 text-[var(--px-muted)] sm:col-span-2" data-testid="comparison-semantics-note">
              {isTh
                ? "ฐานและทางเลือกใช้ช่วงเวลาเดียวกัน จำนวนขายคือยอดรวมในช่วงนั้น ไม่ใช่ยอดต่อวัน และระบบไม่คูณจำนวนขายตามวัน หากเป็นสมมติฐาน แต่ละฝั่งต้องไม่เกินสต็อกที่ทำเครื่องหมายว่าสอดคล้อง; ข้อมูลย้อนหลังเป็นยอดที่ผู้ใช้รายงานและอาจเกินสต็อกปัจจุบันได้ โดยกรณีเกินจะไม่ทราบสต็อกคงเหลือ สต็อกที่ไม่ทราบหรือไม่สอดคล้องจะไม่ใช้เป็นข้อจำกัดหรือคำนวณคงเหลือ"
                : "Baseline and scenario share the same horizon. Sales quantity is the total over that horizon, not a daily rate, and is not multiplied by days. For assumptions, each side must not exceed stock marked as compatible; reported historical data may exceed current stock (remaining stock becomes unknown). Unknown or incompatible stock is not used as a constraint or to compute remaining stock."}
            </p>
            <TextField id="comparisonHorizon" label={isTh ? "ช่วงเวลาวิเคราะห์ (1–366 วัน)" : "Analysis Horizon (1–366 days)"} value={horizonDays} onChange={(value) => { setHorizonDays(value); invalidatePending(); }} />
            <TextField id="comparisonLabel" label={isTh ? "ชื่อสินค้า/บริบท (ไม่บังคับ)" : "Product / Context (optional)"} value={productLabel} maxLength={120} onChange={(value) => { setProductLabel(value); invalidatePending(); }} />
            <label className="text-xs sm:col-span-2"><span className="text-[var(--px-text)]">{isTh ? "ที่มาของจำนวนขาย" : "Quantity Evidence"}</span><select value={quantityEvidence} onChange={(event) => { setQuantityEvidence(event.target.value as typeof quantityEvidence); invalidatePending(); }} className="mt-0.5 w-full rounded-md border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-xs text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"><option value="ASSUMPTION">{isTh ? "สมมติฐานเพื่อจำลอง" : "Simulation Assumption"}</option><option value="REPORTED_OBSERVATION">{isTh ? "ข้อมูลย้อนหลังที่ผู้ใช้รายงาน" : "User-Reported Historical Data"}</option></select></label>
            <p className="text-[11px] text-[var(--px-muted)] sm:col-span-2">{isTh ? `แหล่งข้อมูล: ${source === "DEMO" ? "ข้อมูลสาธิตสังเคราะห์" : "กรอกเอง"}` : `Data source: ${source === "DEMO" ? "Synthetic demo data" : "Manual input"}`}</p>
          </div>
        </details>
        <div>{errorMessage && <p role="alert" className="mb-2 rounded-md border border-[var(--px-negative)] bg-[var(--px-danger-surface)] p-2.5 text-xs text-[var(--px-negative-text)]">{errorMessage}</p>}<DsButton type="submit" variant="primary" disabled={loading || saveInFlight} aria-busy={loading} className="min-h-10 w-full rounded-lg px-4 py-2 text-sm font-bold">{loading ? (isTh ? "กำลังเปรียบเทียบ…" : "Comparing…") : (isTh ? "เปรียบเทียบผล" : "Compare")}</DsButton></div>
        </fieldset>
      </form>
      <div className="min-w-0 space-y-3 lg:order-1">
      {!comp ? (
        <section className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-4">
          <h2 className="text-base font-semibold text-[var(--px-ink)]">{isTh ? "ผลการเปรียบเทียบ" : "Comparison Results"}</h2>
          <p className="mt-1.5 text-xs leading-5 text-[var(--px-muted)] sm:text-[13px]">{isTh ? "กรอกข้อมูลฐานและทางเลือก แล้วกด “เปรียบเทียบผล” ระบบจะแสดงกราฟเปรียบเทียบกำไรและตารางผลต่างที่คำนวณจากฝั่งเซิร์ฟเวอร์" : "Enter baseline and scenario inputs, then click “Compare” to view the profit variance chart and server-calculated delta table."}</p>
        </section>
      ) : (
        <section aria-labelledby="comparison-result-title" className="min-w-0 space-y-2.5 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><h2 id="comparison-result-title" className="text-sm font-semibold text-[var(--px-ink)]">{isTh ? "ผลการเปรียบเทียบ" : "Comparison Results"}</h2><p role="status" className="sr-only">{isTh ? "คำนวณผลการเปรียบเทียบแล้ว" : "Comparison results calculated"}</p></div>
        {/* Compact 4-KPI Delta Strip */}
        <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
          <article className="min-w-0 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-2.5"><p className="text-[11px] font-medium text-[var(--px-muted)]">{isTh ? "Δ กำไรขั้นต้น" : "Δ Gross Profit"}</p><p className={`mt-0.5 break-words text-lg font-bold tabular-nums tracking-tight ${comp.delta.grossProfitSatang === null ? "text-[var(--px-unknown-text)]" : BigInt(comp.delta.grossProfitSatang) < 0n ? "text-[var(--px-negative-text)]" : "text-[var(--px-profit-text)]"}`}>{comp.delta.grossProfitSatang === null ? (isTh ? "ไม่ทราบ" : "Unknown") : formatSatangToThb(comp.delta.grossProfitSatang)}</p></article>
          <article className="min-w-0 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-2.5"><p className="text-[11px] font-medium text-[var(--px-muted)]">{isTh ? "Δ รายได้" : "Δ Revenue"}</p><p className="mt-0.5 break-words text-lg font-bold tabular-nums tracking-tight text-[var(--px-revenue-text)]">{formatSatangToThb(comp.delta.revenueSatang)}</p></article>
          <article className="min-w-0 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-2.5"><p className="text-[11px] font-medium text-[var(--px-muted)]">{isTh ? "Δ ต้นทุนขาย" : "Δ COGS"}</p><p className="mt-0.5 break-words text-lg font-bold tabular-nums tracking-tight text-[var(--px-cost-text)]">{comp.delta.cogsSatang === null ? (isTh ? "ไม่ทราบ" : "Unknown") : formatSatangToThb(comp.delta.cogsSatang)}</p></article>
          <article className="min-w-0 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-2.5"><p className="text-[11px] font-medium text-[var(--px-muted)]">{isTh ? "Δ อัตรากำไร" : "Δ Gross Margin"}</p><p className="mt-0.5 break-words text-lg font-bold tabular-nums tracking-tight text-[var(--px-ink)]">{comp.delta.grossMarginPercentagePoints ? formatPercentagePoints(comp.delta.grossMarginPercentagePoints) : (isTh ? "คำนวณไม่ได้" : "Undefined")}</p></article>
        </div>
        <ComparisonVarianceChart result={comp} testId="comparison-profit-chart" grossProfitOnly />
        {/* Mobile labelled metric rows (zero horizontal scroll) */}
        <div className="space-y-2 md:hidden" aria-label={isTh ? "สรุปผลเปรียบเทียบสำหรับหน้าจอแคบ" : "Comparison summary for narrow screens"}>
          {[
            { label: isTh ? "รายได้" : "Revenue", base: formatSatangToThb(comp.baseline.revenueSatang), scen: formatSatangToThb(comp.scenario.revenueSatang), delta: formatSatangToThb(comp.delta.revenueSatang), sub: comp.delta.revenueRelative ? formatRatioPercent(comp.delta.revenueRelative) : null },
            { label: isTh ? "ต้นทุนขาย" : "COGS", base: comp.baseline.cogsSatang === null ? (isTh ? "ไม่ทราบ" : "Unknown") : formatSatangToThb(comp.baseline.cogsSatang), scen: comp.scenario.cogsSatang === null ? (isTh ? "ไม่ทราบ" : "Unknown") : formatSatangToThb(comp.scenario.cogsSatang), delta: comp.delta.cogsSatang === null ? (isTh ? "ไม่ทราบ" : "Unknown") : formatSatangToThb(comp.delta.cogsSatang), sub: comp.delta.cogsRelative ? formatRatioPercent(comp.delta.cogsRelative) : null },
            { label: isTh ? "กำไรขั้นต้น" : "Gross Profit", base: comp.baseline.grossProfitSatang === null ? (isTh ? "ไม่ทราบ" : "Unknown") : formatSatangToThb(comp.baseline.grossProfitSatang), scen: comp.scenario.grossProfitSatang === null ? (isTh ? "ไม่ทราบ" : "Unknown") : formatSatangToThb(comp.scenario.grossProfitSatang), delta: comp.delta.grossProfitSatang === null ? (isTh ? "ไม่ทราบ" : "Unknown") : formatSatangToThb(comp.delta.grossProfitSatang), sub: comp.delta.grossProfitRelative ? formatRatioPercent(comp.delta.grossProfitRelative) : null },
            { label: isTh ? "อัตรากำไรขั้นต้น" : "Gross Margin", base: comp.baseline.grossMargin ? formatRatioPercent(comp.baseline.grossMargin) : (isTh ? "คำนวณไม่ได้" : "Undefined"), scen: comp.scenario.grossMargin ? formatRatioPercent(comp.scenario.grossMargin) : (isTh ? "คำนวณไม่ได้" : "Undefined"), delta: comp.delta.grossMarginPercentagePoints ? formatPercentagePoints(comp.delta.grossMarginPercentagePoints) : (isTh ? "คำนวณไม่ได้" : "Undefined"), sub: comp.delta.grossMarginPercentagePoints ? `${isTh ? "อัตราส่วนแน่นอน" : "Exact ratio"}: ${formatExactPercentagePoints(comp.delta.grossMarginPercentagePoints)}` : null },
            { label: isTh ? "สต็อกคงเหลือ" : "Remaining Stock", base: String(comp.baseline.remainingStock ?? (isTh ? "ไม่ทราบ" : "Unknown")), scen: String(comp.scenario.remainingStock ?? (isTh ? "ไม่ทราบ" : "Unknown")), delta: String(comp.delta.remainingStock ?? (isTh ? "ไม่ทราบ" : "Unknown")), sub: null },
          ].map((row) => (
            <div key={row.label} className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-2.5 text-xs">
              <div className="font-semibold text-[var(--px-ink)]">{row.label}</div>
              <dl className="mt-1.5 grid grid-cols-3 gap-2 tabular-nums">
                <div><dt className="text-[11px] text-[var(--px-muted)]">{isTh ? "ฐาน" : "Baseline"}</dt><dd className="font-medium text-[var(--px-text)]">{row.base}</dd></div>
                <div><dt className="text-[11px] text-[var(--px-muted)]">{isTh ? "ทางเลือก" : "Scenario"}</dt><dd className="font-medium text-[var(--px-text)]">{row.scen}</dd></div>
                <div><dt className="text-[11px] text-[var(--px-muted)]">{isTh ? "ผลต่าง" : "Delta"}</dt><dd className="font-semibold text-[var(--px-ink)]">{row.delta}{row.sub && <span className="block text-[10px] font-normal text-[var(--px-muted)]">{row.sub}</span>}</dd></div>
              </dl>
            </div>
          ))}
        </div>
        {/* Desktop compact table */}
        <div role="region" aria-label={isTh ? "ตารางผลเปรียบเทียบแบบเลื่อนแนวนอน" : "Scrollable comparison results table"} tabIndex={0} className="hidden overflow-x-auto rounded-md md:block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]"><table className="w-full text-left text-[13px]"><caption className="sr-only">{isTh ? "ผลการเงินและสต็อกของฐานและทางเลือก" : "Financial and stock results for baseline and scenario"}</caption><thead><tr className="border-b border-[var(--px-border)] text-xs text-[var(--px-muted)]"><th className="py-1.5">{isTh ? "ตัวชี้วัด" : "Metric"}</th><th className="py-1.5">{isTh ? "ฐาน" : "Baseline"}</th><th className="py-1.5">{isTh ? "ทางเลือก" : "Scenario"}</th><th className="py-1.5">{isTh ? "ผลต่าง" : "Delta"}</th></tr></thead><tbody className="divide-y divide-[var(--px-border)] tabular-nums"><tr><th scope="row" className="py-2 font-medium">{isTh ? "รายได้" : "Revenue"}</th><td>{formatSatangToThb(comp.baseline.revenueSatang)}</td><td>{formatSatangToThb(comp.scenario.revenueSatang)}</td><td>{formatSatangToThb(comp.delta.revenueSatang)}{comp.delta.revenueRelative && <span className="block text-[11px] text-[var(--px-muted)]">{formatRatioPercent(comp.delta.revenueRelative)}</span>}</td></tr><tr><th scope="row" className="py-2 font-medium">{isTh ? "ต้นทุนขาย" : "COGS"}</th><td>{comp.baseline.cogsSatang === null ? (isTh ? "ไม่ทราบ" : "Unknown") : formatSatangToThb(comp.baseline.cogsSatang)}</td><td>{comp.scenario.cogsSatang === null ? (isTh ? "ไม่ทราบ" : "Unknown") : formatSatangToThb(comp.scenario.cogsSatang)}</td><td>{comp.delta.cogsSatang === null ? (isTh ? "ไม่ทราบ" : "Unknown") : formatSatangToThb(comp.delta.cogsSatang)}{comp.delta.cogsRelative && <span className="block text-[11px] text-[var(--px-muted)]">{formatRatioPercent(comp.delta.cogsRelative)}</span>}</td></tr><tr><th scope="row" className="py-2 font-medium">{isTh ? "กำไรขั้นต้น" : "Gross Profit"}</th><td>{comp.baseline.grossProfitSatang === null ? (isTh ? "ไม่ทราบ" : "Unknown") : formatSatangToThb(comp.baseline.grossProfitSatang)}</td><td>{comp.scenario.grossProfitSatang === null ? (isTh ? "ไม่ทราบ" : "Unknown") : formatSatangToThb(comp.scenario.grossProfitSatang)}</td><td>{comp.delta.grossProfitSatang === null ? (isTh ? "ไม่ทราบ" : "Unknown") : formatSatangToThb(comp.delta.grossProfitSatang)}{comp.delta.grossProfitRelative && <span className="block text-[11px] text-[var(--px-muted)]">{formatRatioPercent(comp.delta.grossProfitRelative)}</span>}</td></tr><tr><th scope="row" className="py-2 font-medium">{isTh ? "อัตรากำไรขั้นต้น" : "Gross Margin"}</th><td>{comp.baseline.grossMargin ? formatRatioPercent(comp.baseline.grossMargin) : (isTh ? "คำนวณไม่ได้" : "Undefined")}</td><td>{comp.scenario.grossMargin ? formatRatioPercent(comp.scenario.grossMargin) : (isTh ? "คำนวณไม่ได้" : "Undefined")}</td><td>{comp.delta.grossMarginPercentagePoints ? <><span>{formatPercentagePoints(comp.delta.grossMarginPercentagePoints)}</span><span className="block text-[11px] text-[var(--px-muted)]">{isTh ? "อัตราส่วนแน่นอน" : "Exact ratio"}: {formatExactPercentagePoints(comp.delta.grossMarginPercentagePoints)}</span></> : (isTh ? "คำนวณไม่ได้" : "Undefined")}</td></tr><tr><th scope="row" className="py-2 font-medium">{isTh ? "สต็อกคงเหลือ" : "Remaining Stock"}</th><td>{comp.baseline.remainingStock ?? (isTh ? "ไม่ทราบ" : "Unknown")}</td><td>{comp.scenario.remainingStock ?? (isTh ? "ไม่ทราบ" : "Unknown")}</td><td>{comp.delta.remainingStock ?? (isTh ? "ไม่ทราบ" : "Unknown")}</td></tr></tbody></table></div><p className="text-[11px] text-[var(--px-muted)]">{isTh ? "หน่วยจุดเปอร์เซ็นต์แสดงค่าอ่านง่าย พร้อมอัตราส่วนแน่นอนที่ระบบส่งกลับ" : "Percentage points are shown in readable form alongside the exact server-returned ratio."}</p>{BigInt(comp.delta.revenueSatang) > 0n && comp.delta.grossProfitSatang !== null && BigInt(comp.delta.grossProfitSatang) < 0n && <p className="rounded-md bg-[var(--px-canvas)] p-2.5 text-xs leading-5 text-[var(--px-text)]">{isTh ? "รายได้เพิ่มขึ้นแต่กำไรขั้นต้นลดลง เพราะต้นทุนขายเพิ่มขึ้นมากกว่ารายได้ที่เพิ่ม" : "Revenue increased while gross profit decreased because COGS grew more than revenue."}</p>}</section>
      )}
      <ReportSaveControl envelope={envelope} canSave={comp !== null} idPrefix="comparison" />
      </div>
      </div>
    </div>
  );
}
