"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { EvaluationEnvelope, InversePricingInput } from "@pronexia/contracts";
import { useEvaluationLifecycle } from "../hooks/useEvaluationLifecycle";
import { formatRatioPercent, formatSignedSatangInput, formatSatangInput, formatSatangToThb, parseSignedThbToSatangString, parseThbToSatangString } from "../lib/format";
import { useDraftTransfer } from "./DraftTransfer";
import { ReportSaveControl } from "./ReportSaveControl";
import { DsBadge, DsButton, DsInput } from "../ui";
import {
  formatInverseInterval,
  formatInverseStatus,
  MAX_MONEY_SATANG,
  type InversePricingResult,
} from "../lib/financial-presentation";

const MAX_MONEY = MAX_MONEY_SATANG;
const intervalDescription = formatInverseInterval;
const statusText = formatInverseStatus;

function PriceIntervalRow({ interval }: {
  interval: InversePricingResult["businessPriceInterval"];
}) {
  if (interval.kind === "FINITE") {
    return (
      <div aria-hidden="true" className="flex min-w-0 items-center gap-2 text-xs">
        <span className="min-w-0 break-words rounded-md border border-[var(--px-border)] bg-[var(--px-surface)] px-2 py-2 font-semibold tabular-nums text-[var(--px-ink)]">{formatSatangToThb(interval.minimum.satang)}</span>
        <span className="h-px min-w-3 flex-1 border-t-2 border-[var(--px-forest)]" />
        <span className="min-w-0 break-words rounded-md border border-[var(--px-border)] bg-[var(--px-surface)] px-2 py-2 font-semibold tabular-nums text-[var(--px-ink)]">{formatSatangToThb(interval.maximum.satang)}</span>
      </div>
    );
  }
  if (interval.kind === "UNBOUNDED") {
    return (
      <div aria-hidden="true" className="flex min-w-0 items-center gap-2 text-xs">
        <span className="min-w-0 break-words rounded-md border border-[var(--px-border)] bg-[var(--px-surface)] px-2 py-2 font-semibold tabular-nums text-[var(--px-ink)]">เริ่ม {formatSatangToThb(interval.minimum.satang)}</span>
        <span className="h-px min-w-3 flex-1 border-t-2 border-dashed border-[var(--px-forest)]" />
        <span className="shrink-0 font-semibold text-[var(--px-forest)]">ไม่มีเพดาน →</span>
      </div>
    );
  }
  return (
    <p aria-hidden="true" className={`rounded-md border border-dashed px-3 py-2 text-xs leading-5 ${interval.kind === "EMPTY" ? "border-[var(--px-negative)] text-[var(--px-negative-text)]" : "border-[var(--px-unknown)] text-[var(--px-unknown-text)]"}`}>
      {intervalDescription(interval)}
    </p>
  );
}

function PriceBoundsFigure({ result }: { result: InversePricingResult }) {
  const businessDescription = intervalDescription(result.businessPriceInterval);
  const supportedDescription = intervalDescription(result.supportedPriceInterval);
  return (
    <figure className="min-w-0 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-4" data-testid="inverse-pricing-price-bounds">
      <figcaption className="text-sm font-semibold text-[var(--px-ink)]">ช่วงราคาตามเป้ากำไร</figcaption>
      <div
        role="img"
        aria-label={`กรอบราคาธุรกิจ: ${businessDescription}. กรอบราคาที่ระบบรองรับ: ${supportedDescription}. แผนภาพแสดงสถานะและปลายช่วง ไม่ใช้สเกลราคาทั้งช่วง`}
        tabIndex={0}
        className="mt-4 space-y-3 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]"
      >
        <div aria-hidden="true" className="space-y-1">
          <p className="text-xs font-medium text-[var(--px-muted)]">กรอบธุรกิจ</p>
          <PriceIntervalRow interval={result.businessPriceInterval} />
        </div>
        <div aria-hidden="true" className="space-y-1">
          <p className="text-xs font-medium text-[var(--px-muted)]">กรอบที่ระบบรองรับ</p>
          <PriceIntervalRow interval={result.supportedPriceInterval} />
        </div>
      </div>
      <dl className="mt-4 grid min-w-0 gap-3 border-t border-[var(--px-border)] pt-3 text-sm">
        <div className="min-w-0"><dt className="text-xs text-[var(--px-muted)]">ช่วงราคาตามกรอบธุรกิจ</dt><dd className="mt-1 break-words">{businessDescription}</dd></div>
        <div className="min-w-0"><dt className="text-xs text-[var(--px-muted)]">ช่วงราคาที่ระบบรองรับ</dt><dd className="mt-1 break-words">{supportedDescription}</dd></div>
      </dl>
      <p className="mt-3 text-xs leading-5 text-[var(--px-muted)]">เส้นแสดงสถานะและปลายช่วง ตัวเลขและเหตุผลด้านบนเป็นข้อมูลอ้างอิง · ไม่ใช่สเกลราคา</p>
    </figure>
  );
}

function statusTone(result: InversePricingResult): "profit" | "danger" | "unknown" | "neutral" {
  if (result.status === "FEASIBLE") return "profit";
  if (result.status === "INFEASIBLE") return "danger";
  if (result.status === "PARTIAL") return "unknown";
  return "neutral";
}

function limitationText(code: string) {
  if (code === "NO_TARGET_SELECTED") return "ยังไม่ได้เลือกเป้ากำไร จึงไม่มีช่วงราคาหรือผลการเงินให้บันทึก";
  if (code === "POSITIVE_GROSS_PROFIT_TARGET_WITH_ZERO_QUANTITY") return "จำนวนขายเป็นศูนย์ ทำให้กำไรขั้นต้นเป็นศูนย์ไม่ว่าราคาต่อชิ้นจะเป็นเท่าใด";
  if (code === "UNIT_COST_UNKNOWN_FOR_INVERSE_PRICING") return "ยังไม่ทราบต้นทุนต่อชิ้น จึงคำนวณราคาที่ทำให้ถึงเป้ากำไรไม่ได้";
  if (code === "MINIMUM_REQUIRED_PRICE_EXCEEDS_BUSINESS_MAXIMUM") return "ราคาที่ต้องใช้สูงกว่าราคาสูงสุดของธุรกิจที่ระบุ";
  if (code === "MINIMUM_REQUIRED_PRICE_OUTSIDE_SUPPORTED_DOMAIN") return "ราคาที่ต้องใช้สูงกว่าขีดจำกัดราคาที่ระบบรองรับ";
  if (code === "BUSINESS_PRICE_BOUNDS_OUTSIDE_SUPPORTED_DOMAIN") return "ขอบเขตราคาของธุรกิจอยู่นอกช่วงราคาที่ระบบรองรับ";
  if (code === "TARGET_EXCEEDS_MAXIMUM_POSSIBLE_GROSS_PROFIT") return "เป้ากำไรสูงกว่ากำไรสูงสุดภายในเพดานราคาที่ระบุ";
  return code;
}

function MoneyField({
  id,
  label,
  value,
  onChange,
  hint,
  placeholder,
  disabled = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <DsInput
      id={id}
      name={id}
      label={label}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      spellCheck={false}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
      placeholder={placeholder}
      hint={hint}
      className="mt-1 min-h-11 rounded-lg bg-[var(--px-surface-raised)] py-2.5"
    />
  );
}

interface RetainedInversePricingState {
  productLabel: string;
  unitCost: string;
  costUnknown: boolean;
  salesQuantity: string;
  minimumGrossProfit: string;
  minimumUnitPrice: string;
  maximumUnitPrice: string;
  horizonDays: string;
  source: "MANUAL" | "DEMO";
  envelope: EvaluationEnvelope | null;
}

export function InversePricingPanel({
  initialInput,
  active = true,
}: {
  initialInput?: InversePricingInput;
  active?: boolean;
}) {
  const { setDraftDirty, pendingSave, transferRevision, getRetainedPanel, setRetainedPanel } = useDraftTransfer();
  const retained = getRetainedPanel<RetainedInversePricingState>("INVERSE_PRICING");
  const mountRevisionRef = useRef(transferRevision);
  const saveInFlight = pendingSave?.status === "SAVING";
  const [productLabel, setProductLabel] = useState(() => retained?.productLabel ?? (initialInput?.context.productLabel ?? ""));
  const [unitCost, setUnitCost] = useState(() => retained?.unitCost ?? (initialInput?.unitCostSatang == null ? "" : formatSatangInput(initialInput.unitCostSatang)));
  const [costUnknown, setCostUnknown] = useState(() => retained?.costUnknown ?? (initialInput?.unitCostSatang === null));
  const [salesQuantity, setSalesQuantity] = useState(() => retained?.salesQuantity ?? (initialInput ? String(initialInput.salesQuantity) : ""));
  const [minimumGrossProfit, setMinimumGrossProfit] = useState(() => retained?.minimumGrossProfit ?? (initialInput?.minimumGrossProfitSatang == null ? "" : formatSignedSatangInput(initialInput.minimumGrossProfitSatang)));
  const [minimumUnitPrice, setMinimumUnitPrice] = useState(() => retained?.minimumUnitPrice ?? (initialInput?.minimumUnitPriceSatang == null ? "" : formatSatangInput(initialInput.minimumUnitPriceSatang)));
  const [maximumUnitPrice, setMaximumUnitPrice] = useState(() => retained?.maximumUnitPrice ?? (initialInput?.maximumUnitPriceSatang == null ? "" : formatSatangInput(initialInput.maximumUnitPriceSatang)));
  const [horizonDays, setHorizonDays] = useState(() => retained?.horizonDays ?? String(initialInput?.context.horizonDays ?? 30));
  const [source, setSource] = useState<"MANUAL" | "DEMO">(() => retained?.source ?? (initialInput?.context.source ?? "MANUAL"));
  const { loading, envelope, errorMessage, invalidateDraft, setValidationError, evaluate } = useEvaluationLifecycle(retained?.envelope);

  const latestRef = useRef<RetainedInversePricingState>({
    productLabel, unitCost, costUnknown, salesQuantity, minimumGrossProfit, minimumUnitPrice, maximumUnitPrice, horizonDays, source, envelope,
  });
  useEffect(() => {
    latestRef.current = { productLabel, unitCost, costUnknown, salesQuantity, minimumGrossProfit, minimumUnitPrice, maximumUnitPrice, horizonDays, source, envelope };
  }, [productLabel, unitCost, costUnknown, salesQuantity, minimumGrossProfit, minimumUnitPrice, maximumUnitPrice, horizonDays, source, envelope]);
  useEffect(() => {
    const revision = mountRevisionRef.current;
    return () => { setRetainedPanel("INVERSE_PRICING", latestRef.current, revision); };
  }, [setRetainedPanel]);
  const inverseResult = envelope?.resultSnapshot.analysisType === "INVERSE_PRICING" ? envelope.resultSnapshot : null;
  const inverseInput = envelope?.inputSnapshot.analysisType === "INVERSE_PRICING" ? envelope.inputSnapshot : null;
  const canSave = inverseResult !== null && inverseResult.status !== "NOT_EVALUATED";

  function invalidateInput() {
    setSource("MANUAL");
    setDraftDirty(true);
    invalidateDraft();
  }

  useEffect(() => {
    if (!active) invalidateDraft();
  }, [active, invalidateDraft]);

  function loadDemo() {
    if (saveInFlight) return;
    setProductLabel("Classic Cotton T-Shirt (Synthetic Demo)");
    setUnitCost("1300");
    setCostUnknown(false);
    setSalesQuantity("100");
    setMinimumGrossProfit("70000");
    setMinimumUnitPrice("");
    setMaximumUnitPrice("");
    setHorizonDays("30");
    setSource("DEMO");
    setDraftDirty(true);
    invalidateDraft();
  }

  function parseOptionalPrice(value: string, label: string): string | null | false {
    if (value.trim() === "") return null;
    const satang = parseThbToSatangString(value);
    if (satang === null || BigInt(satang) > MAX_MONEY) {
      setValidationError(`${label}ต้องเป็นจำนวนเงินบาทระหว่าง 0 ถึง 10,000,000,000 บาท และมีทศนิยมไม่เกิน 2 ตำแหน่ง`);
      return false;
    }
    return satang;
  }

  async function handleEvaluate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saveInFlight) return;
    setDraftDirty(true);

    let unitCostSatang: string | null = null;
    if (!costUnknown) {
      unitCostSatang = parseThbToSatangString(unitCost);
      if (unitCostSatang === null || BigInt(unitCostSatang) > MAX_MONEY) {
        setValidationError("ต้นทุนต่อชิ้นต้องเป็นจำนวนเงินบาทระหว่าง 0 ถึง 10,000,000,000 บาท หรือเลือกไม่ทราบต้นทุน");
        return;
      }
    }

    if (!/^\d+$/.test(salesQuantity.trim())) {
      setValidationError("จำนวนขายที่ใช้คำนวณต้องเป็นจำนวนเต็มตั้งแต่ 0 ถึง 1,000,000,000 ชิ้น");
      return;
    }
    const quantity = Number(salesQuantity.trim());
    if (!Number.isSafeInteger(quantity) || quantity > 1_000_000_000) {
      setValidationError("จำนวนขายที่ใช้คำนวณต้องไม่เกิน 1,000,000,000 ชิ้น");
      return;
    }

    let grossProfitTarget: string | null = null;
    if (minimumGrossProfit.trim() !== "") {
      grossProfitTarget = parseSignedThbToSatangString(minimumGrossProfit);
      if (grossProfitTarget === null || grossProfitTarget.length > 101) {
        setValidationError("เป้ากำไรขั้นต้นต้องเป็นจำนวนเงินบาท มีทศนิยมไม่เกิน 2 ตำแหน่ง และใส่ค่าติดลบได้");
        return;
      }
    }

    const floor = parseOptionalPrice(minimumUnitPrice, "ราคาขั้นต่ำ ");
    if (floor === false) return;
    const ceiling = parseOptionalPrice(maximumUnitPrice, "ราคาสูงสุด ");
    if (ceiling === false) return;
    if (floor !== null && ceiling !== null && BigInt(floor) > BigInt(ceiling)) {
      setValidationError("ราคาขั้นต่ำต้องไม่สูงกว่าราคาสูงสุด");
      return;
    }

    if (!/^\d+$/.test(horizonDays.trim()) || Number(horizonDays.trim()) < 1 || Number(horizonDays.trim()) > 366) {
      setValidationError("ช่วงเวลาวิเคราะห์ต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 366 วัน");
      return;
    }

    await evaluate({
      analysisType: "INVERSE_PRICING",
      context: {
        currency: "THB",
        taxBasis: "EX_VAT",
        horizonDays: Number(horizonDays.trim()),
        productLabel: productLabel.trim() || null,
        source,
        quantityEvidence: "ASSUMPTION",
      },
      salesQuantity: quantity,
      unitCostSatang,
      minimumGrossProfitSatang: grossProfitTarget,
      minimumUnitPriceSatang: floor,
      maximumUnitPriceSatang: ceiling,
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-3xl text-xs text-[var(--px-muted)]">
          กำหนดจำนวนขายและต้นทุนไว้คงที่ เพื่อหาว่าราคาเท่าใดจึงจะถึงเป้ากำไรขั้นต้น (ไม่พยากรณ์ยอดขาย)
        </p>
        <DsButton type="button" variant="secondary" size="sm" disabled={loading || saveInFlight} onClick={loadDemo} className="min-h-7 shrink-0 rounded px-2.5 py-0.5 text-xs">
          ใส่ข้อมูลสังเคราะห์
        </DsButton>
      </div>

      <div className="grid min-w-0 items-start gap-2.5 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
      <form id="inverse-pricing-form" onSubmit={handleEvaluate} className="min-w-0 space-y-2 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-2.5 lg:order-2 [@media(min-width:1024px)_and_(min-height:680px)]:sticky [@media(min-width:1024px)_and_(min-height:680px)]:top-2">
        <h2 className="text-sm font-semibold text-[var(--px-ink)]">เงื่อนไขราคา</h2>
        {saveInFlight && <p data-testid="inverse-pricing-saving-status" role="status" className="rounded-md border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-2.5 text-xs text-[var(--px-text)]">กำลังบันทึกผลชุดที่เลือกไว้…</p>}
        <fieldset disabled={saveInFlight} className="min-w-0 space-y-2.5 border-0 p-0">
        <legend className="sr-only">เงื่อนไขราคาตามเป้ากำไร</legend>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <MoneyField
              id="inverse-pricing-cost"
              label="ต้นทุนต่อชิ้น (บาท)"
              value={costUnknown ? "" : unitCost}
              onChange={(value) => { setUnitCost(value); invalidateInput(); }}
              placeholder="เช่น 1300…"
              disabled={costUnknown}
            />
            <label className="mt-1 flex items-center gap-1.5 text-[11px] text-[var(--px-muted)]">
              <input type="checkbox" checked={costUnknown} onChange={(event) => { setCostUnknown(event.target.checked); invalidateInput(); }} />
              ยังไม่ทราบต้นทุน
            </label>
          </div>
          <DsInput
            id="inverse-pricing-quantity"
            name="inverse-pricing-quantity"
            label="จำนวนขายคงที่ (ชิ้น)"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            spellCheck={false}
            value={salesQuantity}
            onChange={(event) => { setSalesQuantity(event.target.value); invalidateInput(); }}
            placeholder="เช่น 100…"
            className="mt-0.5 min-h-9 rounded-md bg-[var(--px-surface-raised)] py-1.5 text-[13px]"
          />
        </div>
        <MoneyField
          id="inverse-pricing-target"
          label="เป้ากำไรขั้นต้นขั้นต่ำ (บาท)"
          value={minimumGrossProfit}
          onChange={(value) => { setMinimumGrossProfit(value); invalidateInput(); }}
          placeholder="เช่น 70000…"
          hint="ใส่ค่าติดลบได้เมื่อกำหนดขาดทุนสูงสุด"
        />
        <div className="grid grid-cols-2 gap-2">
          <MoneyField
            id="inverse-pricing-floor"
            label="ราคาขั้นต่ำ (ไม่บังคับ)"
            value={minimumUnitPrice}
            onChange={(value) => { setMinimumUnitPrice(value); invalidateInput(); }}
            placeholder="เช่น 1500…"
          />
          <MoneyField
            id="inverse-pricing-ceiling"
            label="ราคาสูงสุด (ไม่บังคับ)"
            value={maximumUnitPrice}
            onChange={(value) => { setMaximumUnitPrice(value); invalidateInput(); }}
            placeholder="เช่น 2500…"
          />
        </div>
        <details className="rounded-md border border-[var(--px-border)] bg-[var(--px-surface-raised)]/50 px-2.5 py-1.5">
          <summary className="cursor-pointer text-xs font-medium text-[var(--px-muted)] hover:text-[var(--px-ink)]">บริบทเพิ่มเติม (ชื่อสินค้า · ช่วงเวลา)</summary>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <DsInput
              id="inverse-pricing-product"
              name="inverse-pricing-product"
              label="สินค้า / บริบท"
              type="text"
              autoComplete="off"
              maxLength={120}
              value={productLabel}
              onChange={(event) => { setProductLabel(event.target.value); invalidateInput(); }}
              placeholder="เช่น เสื้อยืดผ้าฝ้าย…"
              className="mt-0.5 min-h-9 rounded-md bg-[var(--px-surface-raised)] py-1.5 text-[13px]"
            />
            <DsInput
              id="inverse-pricing-horizon"
              name="inverse-pricing-horizon"
              label="ช่วงเวลา (วัน)"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={horizonDays}
              onChange={(event) => { setHorizonDays(event.target.value); invalidateInput(); }}
              className="mt-0.5 min-h-9 rounded-md bg-[var(--px-surface-raised)] py-1.5 text-[13px]"
            />
          </div>
        </details>
        {errorMessage && <p role="alert" className="rounded-md border border-[var(--px-negative)] bg-[var(--px-danger-surface)] p-2.5 text-xs text-[var(--px-negative-text)]">{errorMessage}</p>}
        <DsButton type="submit" variant="citron" disabled={loading || saveInFlight} aria-busy={loading} className="min-h-10 w-full rounded-lg px-4 py-2 text-sm font-bold">
          {loading ? "กำลังคำนวณ…" : "คำนวณราคาตามเป้ากำไร"}
        </DsButton>
        </fieldset>
      </form>

      <section id="inverse-pricing-result" aria-labelledby="inverse-pricing-result-title" aria-live="polite" className="min-w-0 space-y-2.5 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="inverse-pricing-result-title" className="text-sm font-semibold text-[var(--px-ink)]">ผลตามเงื่อนไขที่ระบุ</h2>
          {inverseResult && (
            <DsBadge tone={statusTone(inverseResult)}>{inverseResult.status === "FEASIBLE" ? "มีช่วงราคาที่สอดคล้อง" : inverseResult.status === "INFEASIBLE" ? "ไม่มีราคาตามกรอบธุรกิจ" : inverseResult.status === "PARTIAL" ? "ผลยังไม่ครบ" : "ยังไม่ได้ประเมิน"}</DsBadge>
          )}
        </div>
        {errorMessage && <p role="alert" className="rounded-md border border-[var(--px-negative)] bg-[var(--px-danger-surface)] p-2.5 text-xs text-[var(--px-negative-text)]">{errorMessage}</p>}
        {loading ? (
          <p role="status" className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-3 text-xs text-[var(--px-text)]">กำลังคำนวณจากข้อมูลล่าสุด…</p>
        ) : !inverseResult || !inverseInput ? (
          <p className="rounded-lg border border-dashed border-[var(--px-border)] bg-[var(--px-surface-raised)] p-3 text-xs leading-5 text-[var(--px-muted)]">กรอกต้นทุน จำนวนขาย และเป้ากำไร จากนั้นคำนวณเพื่อดูช่วงราคาที่ระบบตรวจสอบได้</p>
        ) : (
          <div className="space-y-2.5" data-testid="inverse-pricing-result-content">
            <p data-testid="inverse-pricing-status" role="status" className="text-xs leading-5 text-[var(--px-muted)]">{statusText(inverseResult)}</p>

            {/* Compact 4-KPI summary: Min Price (Primary), Mathematical Min, Surplus, Shortfall */}
            <dl className="grid min-w-0 grid-cols-2 gap-2 xl:grid-cols-4">
              <div className="min-w-0 rounded-lg border border-[var(--px-border)] border-t-2 border-t-[var(--px-citron)] bg-[var(--px-surface-raised)] p-2.5">
                <dt className="text-[11px] text-[var(--px-muted)]">ราคาขั้นต่ำที่ระบบรองรับ</dt>
                <dd data-testid="inverse-pricing-recommended-price" className="mt-0.5 break-words text-base font-bold tabular-nums text-[var(--px-ink)] sm:text-lg">
                  {inverseInput.salesQuantity === 0 && inverseResult.status === "FEASIBLE" && inverseResult.supportedPriceInterval.kind === "FINITE"
                    ? "ไม่ต้องเลือกราคาเมื่อจำนวนขายเป็นศูนย์"
                    : inverseResult.recommendedUnitPriceSatang === null
                      ? "ไม่มีราคาที่ระบบแสดงได้"
                      : formatSatangToThb(inverseResult.recommendedUnitPriceSatang)}
                </dd>
              </div>
              <div className="min-w-0 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-2.5">
                <dt className="text-[11px] text-[var(--px-muted)]">ขั้นต่ำทางคณิตศาสตร์</dt>
                <dd className="mt-0.5 break-words text-base font-bold tabular-nums text-[var(--px-ink)] sm:text-lg">
                  {inverseResult.minimumRequiredUnitPriceSatang === null ? "ยังระบุไม่ได้" : formatSatangToThb(inverseResult.minimumRequiredUnitPriceSatang)}
                </dd>
              </div>
              <div className="min-w-0 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-2.5">
                <dt className="text-[11px] text-[var(--px-muted)]">กำไรสูงกว่าเป้า</dt>
                <dd data-testid="inverse-pricing-surplus" className="mt-0.5 break-words text-base font-semibold tabular-nums text-[var(--px-profit-text)]">{inverseResult.grossProfitSurplusSatang === null ? "ยังระบุไม่ได้" : formatSatangToThb(inverseResult.grossProfitSurplusSatang)}</dd>
              </div>
              <div className="min-w-0 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-2.5">
                <dt className="text-[11px] text-[var(--px-muted)]">กำไรที่ยังขาดจากเป้า</dt>
                <dd data-testid="inverse-pricing-shortfall" className="mt-0.5 break-words text-base font-semibold tabular-nums text-[var(--px-ink)]">{inverseResult.grossProfitShortfallSatang === null ? "ยังระบุไม่ได้" : formatSatangToThb(inverseResult.grossProfitShortfallSatang)}</dd>
              </div>
            </dl>

            <PriceBoundsFigure result={inverseResult} />

            {inverseResult.result ? (
              <dl className="grid min-w-0 grid-cols-2 gap-x-4 gap-y-1.5 border-t border-[var(--px-border)] pt-2 text-xs sm:grid-cols-3" data-testid="inverse-pricing-financial-result">
                <div className="min-w-0"><dt className="text-[11px] text-[var(--px-muted)]">ราคาที่ใช้คำนวณ</dt><dd className="break-words font-semibold tabular-nums">{inverseResult.result.unitPriceSatang === null ? "ไม่มีราคา (จำนวนขาย 0)" : formatSatangToThb(inverseResult.result.unitPriceSatang)}</dd></div>
                <div className="min-w-0"><dt className="text-[11px] text-[var(--px-muted)]">รายรับ</dt><dd className="break-words font-semibold tabular-nums text-[var(--px-revenue-text)]">{formatSatangToThb(inverseResult.result.revenueSatang)}</dd></div>
                <div className="min-w-0"><dt className="text-[11px] text-[var(--px-muted)]">ต้นทุนขาย</dt><dd className="break-words font-semibold tabular-nums text-[var(--px-cost-text)]">{inverseResult.result.cogsSatang === null ? "ยังระบุไม่ได้" : formatSatangToThb(inverseResult.result.cogsSatang)}</dd></div>
                <div className="min-w-0"><dt className="text-[11px] text-[var(--px-muted)]">กำไรขั้นต้น</dt><dd data-testid="inverse-pricing-gross-profit" className="break-words font-semibold tabular-nums text-[var(--px-profit-text)]">{inverseResult.result.grossProfitSatang === null ? "ยังระบุไม่ได้" : formatSatangToThb(inverseResult.result.grossProfitSatang)}</dd></div>
                <div className="min-w-0"><dt className="text-[11px] text-[var(--px-muted)]">อัตรากำไรขั้นต้น</dt><dd className="break-words font-semibold tabular-nums">{inverseResult.result.grossMargin === null ? "คำนวณไม่ได้ (รายรับ 0)" : formatRatioPercent(inverseResult.result.grossMargin)}</dd></div>
                <div className="min-w-0"><dt className="text-[11px] text-[var(--px-muted)]">ความครบถ้วน</dt><dd className="font-semibold">{inverseResult.result.completeness === "COMPLETE" ? "ครบถ้วน" : "บางส่วน"}</dd></div>
              </dl>
            ) : (
              <p className="rounded-lg border-l-2 border-[var(--px-unknown)] bg-[var(--px-unknown-surface)] p-2.5 text-xs leading-5 text-[var(--px-unknown-text)]">
                {inverseInput.salesQuantity > 0 && inverseInput.unitCostSatang === null
                  ? "ไม่สามารถยืนยันราคาหรือผลกำไรได้ เพราะยังไม่ทราบต้นทุนต่อชิ้น"
                  : inverseResult.businessPriceInterval.kind === "EMPTY"
                    ? intervalDescription(inverseResult.businessPriceInterval)
                  : inverseResult.supportedPriceInterval.kind === "EMPTY"
                    ? "มีค่าขั้นต่ำทางคณิตศาสตร์ แต่ไม่มีราคานั้นในขอบเขตที่ระบบรองรับ"
                    : "ไม่มีผลการเงินที่ระบบคำนวณได้สำหรับเงื่อนไขนี้"}
              </p>
            )}

            <details className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)]/50 px-3 py-2 text-xs text-[var(--px-muted)]">
              <summary className="cursor-pointer font-medium text-[var(--px-text)]">ข้อจำกัดและสมมติฐาน ({inverseResult.limitations.length + 1} รายการ)</summary>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
                <li>จำนวนขายเป็นสมมติฐานคงที่ เป็นราคาตามเงื่อนไข ไม่ใช่ราคาที่เหมาะสมที่สุดหรือการพยากรณ์ยอดขาย</li>
                {inverseResult.limitations.map((limitation) => <li key={limitation}>{limitationText(limitation)}</li>)}
              </ul>
            </details>
          </div>
        )}
        <ReportSaveControl
          envelope={envelope}
          canSave={canSave}
          idPrefix="inverse-pricing"
          onEvaluationMismatch={(requestId) => {
            if (envelope?.requestId === requestId) invalidateDraft();
          }}
        />
      </section>
      </div>
    </div>
  );
}
