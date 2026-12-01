"use client";

import { useEffect, useRef, useState } from "react";
import type { ComparisonInput, EvaluationEnvelope } from "@pronexia/contracts";
import { formatExactPercentagePoints, formatPercentagePoints, formatRatioPercent, formatSatangInput, formatSatangToThb, parseThbToSatangString } from "../lib/format";
import { useEvaluationLifecycle } from "../hooks/useEvaluationLifecycle";
import { ReportSaveControl } from "./ReportSaveControl";
import { useDraftTransfer } from "./DraftTransfer";
import { DsButton, DsInput } from "../ui";

type Draft = {
  basePrice: string; baseCost: string; baseQty: string; baseStock: string;
  scenPrice: string; scenCost: string; scenQty: string; scenStock: string;
};
const INITIAL: Draft = { basePrice: "2000", baseCost: "1300", baseQty: "100", baseStock: "150", scenPrice: "1800", scenCost: "1300", scenQty: "120", scenStock: "150" };
const EMPTY: Draft = { basePrice: "", baseCost: "", baseQty: "", baseStock: "", scenPrice: "", scenCost: "", scenQty: "", scenStock: "" };
const MAX_MONEY = 1_000_000_000_000n;

function TextField({ id, label, value, onChange, hint, maxLength }: { id: string; label: string; value: string; onChange: (value: string) => void; hint?: string; maxLength?: number }) {
  return <DsInput id={id} name={id} label={label} type="text" inputMode="decimal" autoComplete="off" spellCheck={false} value={value} onChange={(event) => onChange(event.target.value)} maxLength={maxLength} hint={hint} className="mt-1 min-h-11 rounded-lg bg-[var(--px-surface-raised)] py-2.5" />;
}

function parseStock(value: string, compatible: boolean): { units: number; compatible: boolean } | null | undefined {
  if (!value.trim()) return null;
  if (!/^\d+$/.test(value.trim())) return undefined;
  const units = Number(value.trim());
  return Number.isSafeInteger(units) && units <= 1_000_000_000 ? { units, compatible } : undefined;
}

function grossProfitBarWidth(value: string | null, scale: string): number {
  if (value === null || BigInt(scale) === 0n) return 0;
  const signedValue = BigInt(value);
  const absoluteValue = signedValue < 0n ? -signedValue : signedValue;
  const scaled = (absoluteValue * 1_000_000n) / BigInt(scale);
  return Math.min(50, Number(scaled) / 20_000);
}

function GrossProfitComparisonChart({ baseline, scenario, scale }: { baseline: string | null; scenario: string | null; scale: string }) {
  const rows = [
    { label: "ฐาน", value: baseline },
    { label: "ทางเลือก", value: scenario },
  ];
  const accessibleSummary = rows
    .map(({ label, value }) => `${label} ${value === null ? "ไม่ทราบ" : `${formatSatangToThb(value)} บาท`}`)
    .join("; ");

  return (
    <figure className="rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-4">
      <figcaption className="text-sm font-semibold text-[var(--px-ink)]">กำไรขั้นต้น · ฐานเทียบทางเลือก</figcaption>
      <p className="mt-1 text-xs leading-5 text-[var(--px-muted)]">แกนกลางคือศูนย์บาท แถบด้านซ้ายแสดงค่าติดลบ</p>
      <div role="img" aria-label={`กำไรขั้นต้น: ${accessibleSummary}. แนวกึ่งกลางแสดงศูนย์บาท`} className="mt-4 space-y-4">
        {rows.map(({ label, value }) => {
          const isNegative = value !== null && BigInt(value) < 0n;
          const exactValue = value === null ? "ไม่ทราบ" : formatSatangToThb(value);
          const width = grossProfitBarWidth(value, scale);

          return (
            <div key={label} aria-hidden="true" className="space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs">
                <span className="font-medium text-[var(--px-text)]">{label}</span>
                <span data-testid={!isNegative && value !== null ? "comparison-profit-value" : undefined} className={`break-words text-right font-semibold tabular-nums ${value === null ? "text-[var(--px-unknown-text)]" : isNegative ? "text-[var(--px-negative-text)]" : "text-[var(--px-profit-text)]"}`}>
                  {exactValue}
                </span>
              </div>
              <div className="relative h-3 overflow-hidden rounded-full bg-[var(--px-canvas)]">
                <span data-testid="comparison-zero-line" className="absolute left-1/2 top-0 z-10 h-full w-px bg-[var(--px-ink)]" />
                {value !== null && width > 0 && (
                  <span
                    data-testid="comparison-profit-bar"
                    className={`absolute top-0 h-full ${isNegative ? "right-1/2 rounded-l-full bg-[var(--px-negative)]" : "left-1/2 rounded-r-full bg-[var(--px-profit)]"}`}
                    style={{ width: `${width}%` }}
                  />
                )}
                {value === null && <span className="absolute inset-0 border-y border-dashed border-[var(--px-unknown)]" />}
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs leading-5 text-[var(--px-muted)]">ความยาวแถบใช้เพื่อเปรียบเทียบสัดส่วนเท่านั้น ตัวเลขแสดงค่าจากผลระบบโดยตรง</p>
    </figure>
  );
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
  const { setDraftDirty, transferRevision, getRetainedPanel, setRetainedPanel } = useDraftTransfer();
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
  const [baseStockCompatible, setBaseStockCompatible] = useState(() => retained?.baseStockCompatible ?? (initialInput?.baseline.availableStock?.compatible ?? true));
  const [scenarioStockCompatible, setScenarioStockCompatible] = useState(() => retained?.scenarioStockCompatible ?? (initialInput?.scenario.availableStock?.compatible ?? true));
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
  const grossProfitScale = comp
    ? [comp.baseline.grossProfitSatang, comp.scenario.grossProfitSatang].reduce((largest, value) => {
        if (value === null) return largest;
        const absolute = BigInt(value) < 0n ? -BigInt(value) : BigInt(value);
        return absolute > largest ? absolute : largest;
      }, 0n).toString()
    : "0";
  const edit = (key: keyof Draft, value: string) => {
    setDraft((current) => ({ ...current, [key]: value }));
    if (value.trim() === "" && key === "baseStock") setBaseStockCompatible(true);
    if (value.trim() === "" && key === "scenStock") setScenarioStockCompatible(true);
    invalidatePending();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-[var(--px-muted)]">ล็อกข้อมูลฐานไว้ แล้วปรับหนึ่งทางเลือกเพื่อเทียบผล</p><DsButton type="button" variant="secondary" onClick={loadSsdComparisonDemo} className="min-h-11 rounded-lg px-4 py-2">ใส่ข้อมูลสาธิต</DsButton></div>
      <form onSubmit={handleCompare} className="grid gap-4 lg:grid-cols-2">
        <fieldset className="space-y-3 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface)] p-5"><legend className="px-1 text-base font-semibold">ข้อมูลฐาน</legend>
          <TextField id="basePrice" label="ราคาขายต่อชิ้น (บาท)" value={draft.basePrice} onChange={(value) => edit("basePrice", value)} />
          <TextField id="baseCost" label="ต้นทุนต่อชิ้น (บาท, เว้นว่างเมื่อไม่ทราบ)" value={draft.baseCost} onChange={(value) => edit("baseCost", value)} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><TextField id="baseQty" label="จำนวนขาย (ชิ้น)" value={draft.baseQty} onChange={(value) => edit("baseQty", value)} /><div><TextField id="baseStock" label="สต็อก (ชิ้น, ไม่บังคับ)" value={draft.baseStock} onChange={(value) => edit("baseStock", value)} />{draft.baseStock.trim() !== "" && <label className="mt-2 flex items-center gap-1.5 text-xs text-[var(--px-muted)]"><input type="checkbox" checked={baseStockCompatible} onChange={(event) => { setBaseStockCompatible(event.target.checked); invalidatePending(); }} />สต็อกสอดคล้องกับจำนวนขายฐาน</label>}</div></div>
        </fieldset>
        <fieldset className="space-y-3 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface)] p-5"><legend className="px-1 text-base font-semibold">ทางเลือก</legend>
          <div className="flex flex-wrap gap-4 text-sm"><label className="flex items-center gap-2"><input type="radio" checked={pricingType === "DIRECT"} onChange={() => { setPricingType("DIRECT"); invalidatePending(); }} />กำหนดราคาเอง</label><label className="flex items-center gap-2"><input type="radio" checked={pricingType === "DISCOUNT_BPS"} onChange={() => { setPricingType("DISCOUNT_BPS"); invalidatePending(); }} />กำหนดส่วนลด</label></div>
          {pricingType === "DIRECT" ? <TextField id="scenPrice" label="ราคาขายทางเลือก (บาท)" value={draft.scenPrice} onChange={(value) => edit("scenPrice", value)} /> : <TextField id="discountPct" label="ส่วนลด (%)" value={discountPct} onChange={(value) => { setDiscountPct(value); invalidatePending(); }} hint="รองรับทศนิยมไม่เกิน 2 ตำแหน่ง" />}
          <TextField id="scenCost" label="ต้นทุนต่อชิ้น (บาท, เว้นว่างเมื่อไม่ทราบ)" value={draft.scenCost} onChange={(value) => edit("scenCost", value)} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><TextField id="scenQty" label="จำนวนขาย (ชิ้น)" value={draft.scenQty} onChange={(value) => edit("scenQty", value)} /><div><TextField id="scenStock" label="สต็อก (ชิ้น, ไม่บังคับ)" value={draft.scenStock} onChange={(value) => edit("scenStock", value)} />{draft.scenStock.trim() !== "" && <label className="mt-2 flex items-center gap-1.5 text-xs text-[var(--px-muted)]"><input type="checkbox" checked={scenarioStockCompatible} onChange={(event) => { setScenarioStockCompatible(event.target.checked); invalidatePending(); }} />สต็อกสอดคล้องกับจำนวนขายทางเลือก</label>}</div></div>
        </fieldset>
        <div className="grid gap-3 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface)] p-5 sm:grid-cols-2 lg:col-span-2"><TextField id="comparisonHorizon" label="ช่วงเวลาวิเคราะห์ (วัน)" value={horizonDays} onChange={(value) => { setHorizonDays(value); invalidatePending(); }} /><TextField id="comparisonLabel" label="ชื่อสินค้า/บริบท (ไม่บังคับ)" value={productLabel} maxLength={120} onChange={(value) => { setProductLabel(value); invalidatePending(); }} /><label className="text-sm"><span className="text-[var(--px-text)]">ที่มาของจำนวนขาย</span><select value={quantityEvidence} onChange={(event) => { setQuantityEvidence(event.target.value as typeof quantityEvidence); invalidatePending(); }} className="mt-1 w-full rounded-md border border-[var(--px-border)] bg-[var(--px-surface)] px-3 py-2"><option value="ASSUMPTION">สมมติฐานเพื่อจำลอง</option><option value="REPORTED_OBSERVATION">ข้อมูลย้อนหลังที่ผู้ใช้รายงาน</option></select></label><div className="flex items-end"><p className="text-xs text-[var(--px-muted)]">แหล่งข้อมูล: {source === "DEMO" ? "ข้อมูลสาธิตสังเคราะห์" : "กรอกเอง"}</p></div></div>
        <div className="lg:col-span-2">{errorMessage && <p role="alert" className="mb-3 rounded-md border border-[var(--px-negative)] bg-[var(--px-danger-surface)] p-3 text-sm text-[var(--px-negative-text)]">{errorMessage}</p>}<DsButton type="submit" variant="citron" disabled={loading} aria-busy={loading} className="min-h-12 w-full rounded-lg px-4 py-3 text-sm font-bold">{loading ? "กำลังเปรียบเทียบ…" : "เปรียบเทียบผล"}</DsButton></div>
      </form>
      {comp && <section aria-labelledby="comparison-result-title" className="min-w-0 space-y-4 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface)] p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--px-forest)]">RESULT / COMPARISON</p><h2 id="comparison-result-title" className="mt-1 text-lg font-semibold text-[var(--px-ink)]">ผลการเปรียบเทียบ</h2></div><p role="status" className="sr-only">คำนวณผลการเปรียบเทียบแล้ว</p></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <article className="min-w-0 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-4"><p className="text-xs font-semibold text-[var(--px-muted)]">กำไรขั้นต้น · ทางเลือก − ฐาน</p><p className={`mt-2 break-words text-2xl font-bold tabular-nums tracking-tight ${comp.delta.grossProfitSatang === null ? "text-[var(--px-unknown-text)]" : BigInt(comp.delta.grossProfitSatang) < 0n ? "text-[var(--px-negative-text)]" : "text-[var(--px-profit-text)]"}`}>{comp.delta.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(comp.delta.grossProfitSatang)}</p><p className="mt-2 text-xs text-[var(--px-muted)]">ค่าผลต่างตามผลคำนวณของระบบ</p></article>
          <GrossProfitComparisonChart baseline={comp.baseline.grossProfitSatang} scenario={comp.scenario.grossProfitSatang} scale={grossProfitScale} />
        </div>
        <div role="region" aria-label="ตารางผลเปรียบเทียบแบบเลื่อนแนวนอน" tabIndex={0} className="overflow-x-auto rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]"><table className="w-full min-w-[560px] text-left text-sm"><caption className="sr-only">ผลการเงินและสต็อกของฐานและทางเลือก</caption><thead><tr className="border-b border-[var(--px-border)] text-[var(--px-muted)]"><th className="py-2">ตัวชี้วัด</th><th className="py-2">ฐาน</th><th className="py-2">ทางเลือก</th><th className="py-2">ผลต่าง</th></tr></thead><tbody className="divide-y divide-[var(--px-border)]"><tr><th scope="row" className="py-3">รายได้</th><td>{formatSatangToThb(comp.baseline.revenueSatang)}</td><td>{formatSatangToThb(comp.scenario.revenueSatang)}</td><td>{formatSatangToThb(comp.delta.revenueSatang)}{comp.delta.revenueRelative && <span className="block text-xs text-[var(--px-muted)]">{formatRatioPercent(comp.delta.revenueRelative)}</span>}</td></tr><tr><th scope="row" className="py-3">ต้นทุนขาย</th><td>{comp.baseline.cogsSatang === null ? "ไม่ทราบ" : formatSatangToThb(comp.baseline.cogsSatang)}</td><td>{comp.scenario.cogsSatang === null ? "ไม่ทราบ" : formatSatangToThb(comp.scenario.cogsSatang)}</td><td>{comp.delta.cogsSatang === null ? "ไม่ทราบ" : formatSatangToThb(comp.delta.cogsSatang)}{comp.delta.cogsRelative && <span className="block text-xs text-[var(--px-muted)]">{formatRatioPercent(comp.delta.cogsRelative)}</span>}</td></tr><tr><th scope="row" className="py-3">กำไรขั้นต้น</th><td>{comp.baseline.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(comp.baseline.grossProfitSatang)}</td><td>{comp.scenario.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(comp.scenario.grossProfitSatang)}</td><td>{comp.delta.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(comp.delta.grossProfitSatang)}{comp.delta.grossProfitRelative && <span className="block text-xs text-[var(--px-muted)]">{formatRatioPercent(comp.delta.grossProfitRelative)}</span>}</td></tr><tr><th scope="row" className="py-3">อัตรากำไรขั้นต้น</th><td>{comp.baseline.grossMargin ? formatRatioPercent(comp.baseline.grossMargin) : "คำนวณไม่ได้"}</td><td>{comp.scenario.grossMargin ? formatRatioPercent(comp.scenario.grossMargin) : "คำนวณไม่ได้"}</td><td>{comp.delta.grossMarginPercentagePoints ? <><span>{formatPercentagePoints(comp.delta.grossMarginPercentagePoints)}</span><span className="block text-xs text-[var(--px-muted)]">อัตราส่วนแน่นอน: {formatExactPercentagePoints(comp.delta.grossMarginPercentagePoints)}</span></> : "คำนวณไม่ได้"}</td></tr><tr><th scope="row" className="py-3">สต็อกคงเหลือ</th><td>{comp.baseline.remainingStock ?? "ไม่ทราบ"}</td><td>{comp.scenario.remainingStock ?? "ไม่ทราบ"}</td><td>{comp.delta.remainingStock ?? "ไม่ทราบ"}</td></tr></tbody></table></div><p className="text-xs text-[var(--px-muted)]">หน่วยจุดเปอร์เซ็นต์แสดงค่าอ่านง่าย พร้อมอัตราส่วนแน่นอนที่ระบบส่งกลับ</p>{BigInt(comp.delta.revenueSatang) > 0n && comp.delta.grossProfitSatang !== null && BigInt(comp.delta.grossProfitSatang) < 0n && <p className="rounded-md bg-[var(--px-canvas)] p-3 text-sm leading-6 text-[var(--px-text)]">รายได้เพิ่มขึ้นแต่กำไรขั้นต้นลดลง เพราะต้นทุนขายเพิ่มขึ้นมากกว่ารายได้ที่เพิ่ม</p>}</section>}
      <ReportSaveControl envelope={envelope} canSave={comp !== null} idPrefix="comparison" />
    </div>
  );
}
