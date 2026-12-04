"use client";

import { useEffect, useRef, useState } from "react";
import type { EvaluationEnvelope, EvaluationResult, FeasibilityInput } from "@pronexia/contracts";
import { formatFeasibilityBounds, formatFeasibilityNote, formatFeasibilityStatus, formatSatangInput, formatSatangToThb, formatSignedSatangInput, parseSignedThbToSatangString, parseThbToSatangString } from "../lib/format";
import { useEvaluationLifecycle } from "../hooks/useEvaluationLifecycle";
import { ReportSaveControl } from "./ReportSaveControl";
import { useDraftTransfer } from "./DraftTransfer";
import { DsButton, DsInput, DsSelect } from "../ui";

const MAX_MONEY = 1_000_000_000_000n;
type FeasibilityBounds = Extract<EvaluationResult, { analysisType: "FEASIBILITY" }>["bounds"];

function quantityPositionPercent(value: string, maximum: string): number {
  const maximumValue = BigInt(maximum);
  if (maximumValue === 0n) return 0;
  const scaled = (BigInt(value) * 1_000_000n) / maximumValue;
  return Math.min(100, Number(scaled) / 10_000);
}

function formatQuantity(value: string): string {
  return BigInt(value).toLocaleString("th-TH");
}

function FeasibilityRange({ bounds }: { bounds: FeasibilityBounds }) {
  if (bounds.kind === "EMPTY") return null;

  if (bounds.kind === "UNBOUNDED") {
    return (
      <figure data-testid="feasibility-range-unbounded" className="min-w-0 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-4">
        <figcaption className="text-sm font-semibold text-[var(--px-ink)]">แผนภาพขอบเขตจำนวน</figcaption>
        <div role="img" aria-label={`เริ่มที่ ${formatQuantity(bounds.minimum)} ชิ้น และไม่มีขอบเขตบนจากเงื่อนไขที่ระบุ`} className="mt-4">
          <div className="flex min-w-0 items-center gap-3 text-xs">
            <span className="min-w-0 break-all rounded-md border border-[var(--px-border)] bg-[var(--px-surface)] px-2.5 py-2 font-semibold tabular-nums text-[var(--px-ink)]">เริ่ม {formatQuantity(bounds.minimum)} ชิ้น</span>
            <span aria-hidden="true" className="h-px min-w-4 flex-1 border-t-2 border-dashed border-[var(--px-forest)]" />
            <span className="shrink-0 text-lg font-semibold text-[var(--px-forest)]" aria-hidden="true">∞</span>
          </div>
        </div>
        <p className="mt-2 text-xs leading-5 text-[var(--px-muted)]">ไม่มีขอบเขตบนจากเงื่อนไขที่ระบุ · เป็นช่วงเชิงคณิตศาสตร์ ไม่ใช่การคาดการณ์ยอดขาย</p>
      </figure>
    );
  }

  if (bounds.kind === "FINITE") {
    const startPercent = quantityPositionPercent(bounds.minimum, bounds.maximum);
    const spanPercent = Math.max(0, quantityPositionPercent((BigInt(bounds.maximum) - BigInt(bounds.minimum)).toString(), bounds.maximum));

    return (
      <figure className="min-w-0 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-4">
        <figcaption className="text-sm font-semibold text-[var(--px-ink)]">แผนภาพขอบเขตจำนวน</figcaption>
        <div role="img" aria-label={`ช่วงจำนวน ${formatQuantity(bounds.minimum)} ถึง ${formatQuantity(bounds.maximum)} ชิ้น; สเกลจากศูนย์ถึง ${formatQuantity(bounds.maximum)} ชิ้น`} className="mt-4">
          <div className="relative h-5 overflow-hidden rounded-full bg-[var(--px-canvas)]">
            <span className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-[var(--px-forest)]" style={{ left: `${startPercent}%`, width: `${spanPercent}%` }} />
            {spanPercent === 0 && <span className="absolute top-1/2 h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-[var(--px-forest)]" style={{ left: `${startPercent}%` }} />}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs tabular-nums text-[var(--px-muted)]">
          <span className="min-w-0 break-all">เริ่ม {formatQuantity(bounds.minimum)} ชิ้น</span>
          <span className="min-w-0 break-all">สิ้นสุด {formatQuantity(bounds.maximum)} ชิ้น</span>
        </div>
        <p className="mt-2 text-xs leading-5 text-[var(--px-muted)]">ตำแหน่งแสดงช่วงตามสเกล 0 ถึงค่าสูงสุด ตัวเลขอ้างอิงจากผลระบบโดยตรง</p>
      </figure>
    );
  }

  const { minimum, maximum } = bounds;
  if (minimum !== null && maximum !== null) {
    const startPercent = quantityPositionPercent(minimum, maximum);
    const spanPercent = Math.max(0, quantityPositionPercent((BigInt(maximum) - BigInt(minimum)).toString(), maximum));
    return (
      <figure className="min-w-0 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-4">
        <figcaption className="text-sm font-semibold text-[var(--px-ink)]">แผนภาพขอบเขตจำนวน</figcaption>
        <div role="img" aria-label={`ขอบเขตที่ทราบ ${formatQuantity(minimum)} ถึง ${formatQuantity(maximum)} ชิ้น แต่ยังมีเงื่อนไขที่ไม่ทราบ`} className="mt-4">
          <div className="relative h-5 overflow-hidden rounded-full bg-[var(--px-canvas)]">
            <span className="absolute top-1/2 h-2 -translate-y-1/2 border-y border-dashed border-[var(--px-unknown)]" style={{ left: `${startPercent}%`, width: `${spanPercent}%` }} />
            {spanPercent === 0 && <span className="absolute top-1/2 h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-[var(--px-unknown)]" style={{ left: `${startPercent}%` }} />}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs tabular-nums text-[var(--px-muted)]">
          <span className="min-w-0 break-all">เริ่ม {formatQuantity(minimum)} ชิ้น</span>
          <span className="min-w-0 break-all">ขอบเขตบนที่ทราบ {formatQuantity(maximum)} ชิ้น</span>
        </div>
        <p className="mt-2 text-xs leading-5 text-[var(--px-unknown-text)]">ช่วงนี้แสดงขอบเขตที่ทราบ ยังมีเงื่อนไขที่ไม่ทราบ</p>
      </figure>
    );
  }

  if (minimum !== null) {
    return (
      <figure className="min-w-0 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-4">
        <figcaption className="text-sm font-semibold text-[var(--px-ink)]">แผนภาพขอบเขตจำนวน</figcaption>
        <div role="img" aria-label={`ทราบขอบเขตล่าง ${formatQuantity(minimum)} ชิ้น; ยังไม่ทราบขอบเขตบน`} className="mt-4">
          <div className="flex min-w-0 items-center gap-3 text-xs">
            <span className="min-w-0 break-all rounded-md border border-[var(--px-border)] bg-[var(--px-surface)] px-2.5 py-2 font-semibold tabular-nums text-[var(--px-ink)]">เริ่ม {formatQuantity(minimum)} ชิ้น</span>
            <span aria-hidden="true" className="h-px min-w-4 flex-1 border-t-2 border-dashed border-[var(--px-unknown)]" />
            <span className="max-w-[8rem] text-right text-[var(--px-unknown-text)]">ยังไม่ทราบขอบเขตบน</span>
          </div>
        </div>
        <p className="mt-2 text-xs leading-5 text-[var(--px-muted)]">เส้นประสื่อว่าขอบเขตบนยังไม่มีค่าแน่นอน จึงไม่ใช้สเกลตัวเลข</p>
      </figure>
    );
  }

  if (maximum !== null) {
    return (
      <figure className="min-w-0 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-4">
        <figcaption className="text-sm font-semibold text-[var(--px-ink)]">แผนภาพขอบเขตจำนวน</figcaption>
        <div role="img" aria-label={`ยังไม่ทราบขอบเขตล่าง; ทราบขอบเขตบน ${formatQuantity(maximum)} ชิ้น`} className="mt-4">
          <div className="flex min-w-0 items-center gap-3 text-xs">
            <span className="max-w-[8rem] text-[var(--px-unknown-text)]">ยังไม่ทราบขอบเขตล่าง</span>
            <span aria-hidden="true" className="h-px min-w-4 flex-1 border-t-2 border-dashed border-[var(--px-unknown)]" />
            <span className="min-w-0 break-all rounded-md border border-[var(--px-border)] bg-[var(--px-surface)] px-2.5 py-2 font-semibold tabular-nums text-[var(--px-ink)]">ไม่เกิน {formatQuantity(maximum)} ชิ้น</span>
          </div>
        </div>
        <p className="mt-2 text-xs leading-5 text-[var(--px-muted)]">เส้นประสื่อว่าขอบเขตล่างยังไม่มีค่าแน่นอน จึงไม่ใช้สเกลตัวเลข</p>
      </figure>
    );
  }

  return (
    <figure className="min-w-0 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-4">
      <figcaption className="text-sm font-semibold text-[var(--px-ink)]">แผนภาพขอบเขตจำนวน</figcaption>
      <p className="mt-3 rounded-md border border-dashed border-[var(--px-unknown)] px-3 py-3 text-sm text-[var(--px-unknown-text)]">ขอบเขตล่างและขอบเขตบนยังไม่ทราบ</p>
    </figure>
  );
}

function Field({ id, label, value, onChange, placeholder, hint, maxLength }: { id: string; label: string; value: string; onChange: (value: string) => void; placeholder?: string; hint?: string; maxLength?: number }) {
  return <DsInput id={id} name={id} label={label} type="text" inputMode="decimal" autoComplete="off" spellCheck={false} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} maxLength={maxLength} hint={hint} className="mt-1 min-h-11 rounded-lg bg-[var(--px-surface-raised)] py-2.5" />;
}

interface RetainedFeasibilityState {
  unitPrice: string;
  unitCost: string;
  costUnknown: boolean;
  stock: string;
  stockNotApplicable: boolean;
  minRevenue: string;
  minProfit: string;
  horizonDays: string;
  quantityEvidence: "ASSUMPTION" | "REPORTED_OBSERVATION";
  source: "MANUAL" | "DEMO";
  productLabel: string;
  envelope: EvaluationEnvelope | null;
}

export function FeasibilityPanel({ initialInput, active = true }: { initialInput?: FeasibilityInput; active?: boolean }) {
  const { setDraftDirty, transferRevision, getRetainedPanel, setRetainedPanel } = useDraftTransfer();
  const retained = getRetainedPanel<RetainedFeasibilityState>("FEASIBILITY");
  const mountRevisionRef = useRef(transferRevision);

  const [unitPrice, setUnitPrice] = useState(() => retained?.unitPrice ?? (initialInput ? formatSatangInput(initialInput.unitPriceSatang) : ""));
  const [unitCost, setUnitCost] = useState(() => retained?.unitCost ?? (initialInput ? (initialInput.unitCostSatang === null ? "" : formatSatangInput(initialInput.unitCostSatang)) : ""));
  const [costUnknown, setCostUnknown] = useState(() => retained?.costUnknown ?? (initialInput?.unitCostSatang === null));
  const [stock, setStock] = useState(() => retained?.stock ?? (initialInput ? (initialInput.availableStock === null ? "" : String(initialInput.availableStock)) : ""));
  const [stockNotApplicable, setStockNotApplicable] = useState(() => retained?.stockNotApplicable ?? (initialInput?.stockConstraint === "NOT_APPLICABLE"));
  const [minRevenue, setMinRevenue] = useState(() => retained?.minRevenue ?? (initialInput ? (initialInput.minimumRevenueSatang === null ? "" : formatSatangInput(initialInput.minimumRevenueSatang)) : ""));
  const [minProfit, setMinProfit] = useState(() => retained?.minProfit ?? (initialInput ? (initialInput.minimumGrossProfitSatang === null ? "" : formatSignedSatangInput(initialInput.minimumGrossProfitSatang)) : ""));
  const [horizonDays, setHorizonDays] = useState(() => retained?.horizonDays ?? String(initialInput?.context.horizonDays ?? 30));
  const [quantityEvidence, setQuantityEvidence] = useState<"ASSUMPTION" | "REPORTED_OBSERVATION">(() => retained?.quantityEvidence ?? (initialInput?.context.quantityEvidence ?? "ASSUMPTION"));
  const [source, setSource] = useState<"MANUAL" | "DEMO">(() => retained?.source ?? (initialInput?.context.source ?? "MANUAL"));
  const [productLabel, setProductLabel] = useState(() => retained?.productLabel ?? (initialInput?.context.productLabel ?? ""));
  const { loading, envelope, errorMessage, invalidateDraft: invalidateEvaluation, setValidationError, evaluate } = useEvaluationLifecycle(retained?.envelope);

  const latestRef = useRef<RetainedFeasibilityState>({
    unitPrice, unitCost, costUnknown, stock, stockNotApplicable, minRevenue, minProfit, horizonDays, quantityEvidence, source, productLabel, envelope,
  });
  useEffect(() => {
    latestRef.current = { unitPrice, unitCost, costUnknown, stock, stockNotApplicable, minRevenue, minProfit, horizonDays, quantityEvidence, source, productLabel, envelope };
  }, [unitPrice, unitCost, costUnknown, stock, stockNotApplicable, minRevenue, minProfit, horizonDays, quantityEvidence, source, productLabel, envelope]);
  useEffect(() => {
    const revision = mountRevisionRef.current;
    return () => { setRetainedPanel("FEASIBILITY", latestRef.current, revision); };
  }, [setRetainedPanel]);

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
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-[var(--px-muted)]">คำนวณช่วงจำนวนที่สอดคล้องกับเป้าหมาย ไม่ได้รับรองว่าจะขายได้จริง</p><DsButton type="button" variant="secondary" size="sm" onClick={loadFeasibilityDemo} className="min-h-7 rounded px-2.5 py-0.5 text-xs">ใส่ข้อมูลสาธิต</DsButton></div>
      <div className="grid items-start gap-2.5 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
        <form onSubmit={handleSolve} className="min-w-0 space-y-2 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-2.5 lg:order-2 [@media(min-width:1024px)_and_(min-height:680px)]:sticky [@media(min-width:1024px)_and_(min-height:680px)]:top-2">
          <h2 className="text-sm font-semibold">เงื่อนไขและเป้าหมาย</h2>
          <div className="grid grid-cols-2 gap-2">
            <Field id="feasPrice" label="ราคาขาย (บาท)" value={unitPrice} onChange={(value) => { setUnitPrice(value); invalidatePending(); }} />
            <div><div className="flex items-center justify-between gap-1"><label htmlFor="feasCost" className="text-xs text-[var(--px-text)]">ต้นทุน (บาท)</label><label className="flex items-center gap-1 text-[11px] text-[var(--px-muted)]"><input type="checkbox" checked={costUnknown} onChange={(event) => { setCostUnknown(event.target.checked); invalidatePending(); }} />ไม่ทราบ</label></div><input id="feasCost" type="text" inputMode="decimal" disabled={costUnknown} value={costUnknown ? "" : unitCost} onChange={(event) => { setUnitCost(event.target.value); invalidatePending(); }} className="mt-0.5 w-full rounded-md border border-[var(--px-border)] bg-[var(--px-surface-raised)] px-2.5 py-1.5 text-[13px] text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)] disabled:cursor-not-allowed disabled:opacity-55" /></div>
          </div>
          <label className="flex items-center gap-1.5 text-xs text-[var(--px-text)]">
            <input type="checkbox" checked={stockNotApplicable} onChange={(event) => { setStockNotApplicable(event.target.checked); invalidatePending(); }} />
            ไม่ใช้สต็อกเป็นเงื่อนไข
          </label>
          {!stockNotApplicable && <Field id="feasStock" label="สต็อกที่ใช้ได้ (ชิ้น)" value={stock} onChange={(value) => { setStock(value); invalidatePending(); }} hint="เว้นว่างเมื่อไม่ทราบจำนวนสต็อก" />}
          <div className="grid grid-cols-2 gap-2">
            <Field id="feasRevenue" label="เป้ารายได้ขั้นต่ำ (บาท)" value={minRevenue} onChange={(value) => { setMinRevenue(value); invalidatePending(); }} />
            <Field id="feasProfit" label="เป้ากำไรขั้นต้นขั้นต่ำ (บาท)" value={minProfit} onChange={(value) => { setMinProfit(value); invalidatePending(); }} hint="ใส่ค่าติดลบได้" />
          </div>
          <details className="rounded-md border border-[var(--px-border)] bg-[var(--px-surface-raised)]/50 px-2.5 py-1.5">
            <summary className="cursor-pointer text-xs font-medium text-[var(--px-muted)] hover:text-[var(--px-ink)]">บริบทเพิ่มเติม (ชื่อเป้าหมาย · ช่วงเวลา · ที่มา)</summary>
            <div className="mt-2 space-y-2">
              <Field id="feasLabel" label="บริบทเป้าหมาย (ไม่บังคับ)" value={productLabel} maxLength={120} onChange={(value) => { setProductLabel(value); invalidatePending(); }} />
              <div className="grid gap-2 sm:grid-cols-2">
                <Field id="feasHorizon" label="ช่วงเวลาวิเคราะห์ (วัน)" value={horizonDays} onChange={(value) => { setHorizonDays(value); invalidatePending(); }} />
                <DsSelect id="feasEvidence" name="feasEvidence" label="ที่มาของจำนวนขาย" value={quantityEvidence} onChange={(event) => { setQuantityEvidence(event.target.value as typeof quantityEvidence); invalidatePending(); }} className="mt-0.5 min-h-9 rounded-md bg-[var(--px-surface-raised)] py-1.5 text-xs">
                  <option value="ASSUMPTION">สมมติฐานเพื่อจำลอง</option>
                  <option value="REPORTED_OBSERVATION">ข้อมูลย้อนหลังที่ผู้ใช้รายงาน</option>
                </DsSelect>
              </div>
            </div>
          </details>
          {errorMessage && <p role="alert" className="rounded-md bg-[var(--px-danger-surface)] p-2.5 text-xs text-[var(--px-negative-text)]">{errorMessage}</p>}
          <DsButton type="submit" variant="citron" disabled={loading} aria-busy={loading} className="min-h-10 w-full rounded-lg px-4 py-2 text-sm font-bold">{loading ? "กำลังคำนวณ…" : "คำนวณช่วงจำนวน"}</DsButton>
        </form>
        <div className="min-w-0 space-y-2.5 lg:order-1">
        <section className="min-w-0 space-y-2.5 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-3" aria-labelledby="feasibility-results-title" aria-live="polite">
          <h2 id="feasibility-results-title" className="text-sm font-semibold text-[var(--px-ink)]">ผลการประเมินเป้าหมาย</h2>
          {!feas ? (
            <p className="text-xs leading-5 text-[var(--px-muted)]">ระบุเป้าหมายอย่างน้อยหนึ่งรายการ แล้วกดคำนวณ ระบบจะแสดงช่วงเชิงคณิตศาสตร์จากข้อมูลที่ระบุ</p>
          ) : (
            <div className="min-w-0 space-y-2.5">
              <div className="min-w-0 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p data-testid="feas-status" className={`break-words text-lg font-bold tracking-tight sm:text-xl ${feas.status === "FEASIBLE" ? "text-[var(--px-profit-text)]" : feas.status === "INFEASIBLE" ? "text-[var(--px-negative-text)]" : feas.status === "PARTIAL" ? "text-[var(--px-unknown-text)]" : "text-[var(--px-muted)]"}`}>{formatFeasibilityStatus(feas)}</p>
                  <p data-testid="feas-bounds" className="min-w-0 break-all text-xs font-medium text-[var(--px-text)] sm:text-sm">{formatFeasibilityBounds(feas)}</p>
                </div>
                {feas.bounds.kind === "EMPTY" && <p className="mt-1 text-xs text-[var(--px-muted)]">{formatFeasibilityNote(feas.bounds.reason)}</p>}
                {feas.status !== "NOT_EVALUATED" && <FeasibilityRange bounds={feas.bounds} />}
                {feas.status !== "NOT_EVALUATED" && (
                  <dl className="mt-2.5 grid min-w-0 grid-cols-2 gap-2 border-t border-[var(--px-border)] pt-2.5">
                    <div className="min-w-0"><dt className="text-[11px] text-[var(--px-muted)]">กำไรขั้นต้นสูงสุด</dt><dd className={`mt-0.5 break-words text-base font-semibold tabular-nums ${feas.maxGrossProfitSatang == null ? "text-[var(--px-unknown-text)]" : "text-[var(--px-profit-text)]"}`}>{feas.maxGrossProfitSatang == null ? "ไม่ทราบ" : formatSatangToThb(feas.maxGrossProfitSatang)}</dd></div>
                    <div className="min-w-0"><dt className="text-[11px] text-[var(--px-muted)]">กำไรที่ขาดจากเป้า</dt><dd className={`mt-0.5 break-words text-base font-semibold tabular-nums ${feas.shortfallGrossProfitSatang == null ? "text-[var(--px-unknown-text)]" : BigInt(feas.shortfallGrossProfitSatang) > 0n ? "text-[var(--px-negative-text)]" : "text-[var(--px-profit-text)]"}`}>{feas.shortfallGrossProfitSatang == null ? "ไม่ทราบ" : formatSatangToThb(feas.shortfallGrossProfitSatang)}</dd></div>
                  </dl>
                )}
              </div>
              <details className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)]/50 px-3 py-2 text-xs">
                <summary className="cursor-pointer font-medium text-[var(--px-text)]">ข้อจำกัด ({feas.limitations.length + 1} รายการ)</summary>
                <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[var(--px-muted)]">
                  <li>ช่วงที่คำนวณได้อาศัยเงื่อนไขทางคณิตศาสตร์ ผลขายจริงอาจต่างจากสมมติฐาน</li>
                  {feas.limitations.map((limitation) => <li key={limitation}>{formatFeasibilityNote(limitation)}</li>)}
                </ul>
              </details>
            </div>
          )}
        </section>
        <ReportSaveControl envelope={envelope} canSave={feas !== null && feas.status !== "NOT_EVALUATED"} idPrefix="feasibility" />
        </div>
      </div>
    </div>
  );
}
