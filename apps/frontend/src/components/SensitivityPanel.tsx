"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { SensitivityInputSchema, type EvaluationEnvelope, type SensitivityAxis, type SensitivityInput } from "@pronexia/contracts";
import { useEvaluationLifecycle } from "../hooks/useEvaluationLifecycle";
import {
  formatRatioPercent,
  formatSatangInput,
  formatSatangToThb,
  formatSignedSatangInput,
  parseSignedThbToSatangString,
  parseThbToSatangString,
} from "../lib/format";
import { useDraftTransfer, type SensitivityDraftInput } from "./DraftTransfer";
import { ReportSaveControl } from "./ReportSaveControl";
import { DsBadge, DsButton, DsInput } from "../ui";
import { SensitivityNumericChart } from "./ds/FinancialCharts";

const AXIS_LABELS: Record<SensitivityAxis, string> = {
  UNIT_PRICE: "ราคาขายต่อชิ้น (THB)",
  UNIT_COST: "ต้นทุนต่อชิ้น (THB)",
  SALES_QUANTITY: "จำนวนขายรวมในช่วงเวลา (ชิ้น)",
};

const TARGET_STATUS_LABELS: Record<"MET" | "NOT_MET" | "NOT_SELECTED", string> = {
  MET: "ถึงเป้า",
  NOT_MET: "ต่ำกว่าเป้า",
  NOT_SELECTED: "ไม่ระบุเป้า",
};

function formatDeltaPp(delta: { numerator: string; denominator: string } | null) {
  if (!delta) return "ไม่นิยาม";
  const sign = BigInt(delta.numerator) > 0n ? "+" : "";
  return `${sign}${delta.numerator}/${delta.denominator} pp`;
}

function formatAxisPoint(axis: SensitivityAxis, val: string | number) {
  if (axis === "SALES_QUANTITY") return `${Number(val).toLocaleString("th-TH")} ชิ้น`;
  return formatSatangToThb(String(val));
}

function formatSweepInput(input: SensitivityDraftInput) {
  if (input.sweep.axis === "SALES_QUANTITY") return input.sweep.values.join(", ");
  return input.sweep.valuesSatang.map((s) => formatSatangInput(s)).join(", ");
}

const INTEGER_PATTERN = /^\d+$/;
const MAX_QUANTITY = 1_000_000_000;

/** Strict non-negative integer: rejects blank, signs, fractions, exponent/hex notation and out-of-range values. */
function parseStrictInteger(raw: string, max: number): number | null {
  const text = raw.trim();
  if (!INTEGER_PATTERN.test(text)) return null;
  const value = Number(text);
  return Number.isSafeInteger(value) && value <= max ? value : null;
}

interface RetainedSensitivityState {
  unitPrice: string;
  unitCost: string;
  quantity: string;
  stock: string;
  stockCompatible?: boolean;
  horizonDays?: string;
  axis: SensitivityAxis;
  sweepText: string;
  targetProfit: string;
  productLabel: string;
  source: "MANUAL" | "DEMO";
  envelope: EvaluationEnvelope | null;
}

export function SensitivityPanel({
  active,
  initialInput,
}: {
  active: boolean;
  initialInput?: SensitivityDraftInput;
}) {
  const { setDraftDirty, pendingSave, transferRevision, getRetainedPanel, setRetainedPanel } = useDraftTransfer();
  const saveInFlight = pendingSave?.status === "SAVING";
  const retained = getRetainedPanel<RetainedSensitivityState>("SENSITIVITY");
  const mountRevisionRef = useRef(transferRevision);

  const [unitPrice, setUnitPrice] = useState(() => retained?.unitPrice ?? (initialInput ? formatSatangInput(initialInput.baseline.unitPriceSatang) : "2000"));
  const [unitCost, setUnitCost] = useState(() => retained?.unitCost ?? (initialInput ? (initialInput.baseline.unitCostSatang === null ? "" : formatSatangInput(initialInput.baseline.unitCostSatang)) : "1300"));
  const [quantity, setQuantity] = useState(() => retained?.quantity ?? (initialInput ? String(initialInput.baseline.salesQuantity) : "100"));
  const [stock, setStock] = useState(() => retained?.stock ?? (initialInput ? (initialInput.baseline.availableStock ? String(initialInput.baseline.availableStock.units) : "") : "150"));
  const [stockCompatible, setStockCompatible] = useState(() => retained?.stockCompatible ?? (initialInput?.baseline.availableStock?.compatible ?? false));
  const [horizonDays, setHorizonDays] = useState(() => retained?.horizonDays ?? String(initialInput?.context.horizonDays ?? 30));
  const [axis, setAxis] = useState<SensitivityAxis>(() => retained?.axis ?? (initialInput ? initialInput.sweep.axis : "UNIT_PRICE"));
  const [sweepText, setSweepText] = useState(() => retained?.sweepText ?? (initialInput ? formatSweepInput(initialInput) : "1500, 2000, 2500"));
  const [targetProfit, setTargetProfit] = useState(() =>
    retained?.targetProfit ?? (initialInput
      ? (initialInput.minimumGrossProfitSatang === null ? "" : formatSignedSatangInput(initialInput.minimumGrossProfitSatang))
      : "70000"),
  );
  const [productLabel, setProductLabel] = useState(() => retained?.productLabel ?? (initialInput ? (initialInput.context.productLabel ?? "") : "เสื้อยืดรุ่นทดสอบความอ่อนไหว"));
  const [source, setSource] = useState<"MANUAL" | "DEMO">(() => retained?.source ?? (initialInput ? initialInput.context.source : "MANUAL"));
  const [validationError, setValidationError] = useState<string | null>(null);

  const lifecycle = useEvaluationLifecycle(retained?.envelope);

  const latestRef = useRef<RetainedSensitivityState>({
    unitPrice, unitCost, quantity, stock, stockCompatible, horizonDays, axis, sweepText, targetProfit, productLabel, source, envelope: lifecycle.envelope,
  });
  useEffect(() => {
    latestRef.current = { unitPrice, unitCost, quantity, stock, stockCompatible, horizonDays, axis, sweepText, targetProfit, productLabel, source, envelope: lifecycle.envelope };
  }, [unitPrice, unitCost, quantity, stock, stockCompatible, horizonDays, axis, sweepText, targetProfit, productLabel, source, lifecycle.envelope]);
  useEffect(() => {
    const revision = mountRevisionRef.current;
    return () => { setRetainedPanel("SENSITIVITY", latestRef.current, revision); };
  }, [setRetainedPanel]);

  function markEdited() {
    setDraftDirty(true);
    setValidationError(null);
    lifecycle.invalidateDraft();
  }

  function applyDemo() {
    if (saveInFlight) return;
    setUnitPrice("2000");
    setUnitCost("1300");
    setQuantity("100");
    setStock("150");
    setStockCompatible(true);
    setHorizonDays("30");
    setAxis("UNIT_PRICE");
    setSweepText("1500, 2000, 2500");
    setTargetProfit("70000");
    setProductLabel("เสื้อยืดสังเคราะห์ F10");
    setSource("DEMO");
    markEdited();
  }

  function buildInput(): SensitivityInput | null {
    const parsedPrice = parseThbToSatangString(unitPrice);
    const parsedCost = parseThbToSatangString(unitCost);
    if (!parsedPrice || !parsedCost) {
      setValidationError("กรุณากรอกราคาขายและต้นทุนต่อชิ้นเป็นจำนวนเงินที่ไม่ติดลบ");
      return null;
    }
    const parsedHorizon = parseStrictInteger(horizonDays, 366);
    if (parsedHorizon === null || parsedHorizon < 1) {
      setValidationError("ช่วงเวลาต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 366 วัน");
      return null;
    }
    const parsedQty = parseStrictInteger(quantity, MAX_QUANTITY);
    if (parsedQty === null) {
      setValidationError("จำนวนขายฐานต้องกรอกเป็นจำนวนเต็มตั้งแต่ 0 ถึง 1,000,000,000 (เว้นว่างไม่ได้)");
      return null;
    }
    let availableStock: { units: number; compatible: boolean } | null = null;
    if (stock.trim() !== "") {
      const parsedStock = parseStrictInteger(stock, MAX_QUANTITY);
      if (parsedStock === null) {
        setValidationError("สต็อกพร้อมขายต้องเป็นจำนวนเต็มไม่ติดลบ หรือเว้นว่างหากไม่ทราบ");
        return null;
      }
      availableStock = { units: parsedStock, compatible: stockCompatible };
    }
    const exceedsCompatibleStock = (qty: number) => availableStock?.compatible === true && qty > availableStock.units;
    if (exceedsCompatibleStock(parsedQty)) {
      setValidationError("จำนวนขายที่สมมติต้องไม่เกินสต็อกที่สอดคล้อง");
      return null;
    }
    let minimumGrossProfitSatang: string | null = null;
    if (targetProfit.trim() !== "") {
      const parsedTarget = parseSignedThbToSatangString(targetProfit);
      if (!parsedTarget) {
        setValidationError("เป้ากำไรขั้นต้นต้องเป็นตัวเลขที่ถูกต้อง (รองรับ 0 และค่าติดลบ)");
        return null;
      }
      minimumGrossProfitSatang = parsedTarget;
    }

    const rawTokens = sweepText.split(",").map((s) => s.trim());
    if (rawTokens.some((token) => token.length === 0)) {
      setValidationError("กรุณากรอกจุดทดสอบทุกช่องให้ครบ คั่นค่าด้วยเครื่องหมายจุลภาค และอย่าเว้นค่าระหว่างเครื่องหมาย");
      return null;
    }
    if (rawTokens.length < 3 || rawTokens.length > 21) {
      setValidationError("กรุณาระบุค่าที่จะทดสอบระหว่าง 3 ถึง 21 จุด คั่นด้วยเครื่องหมายจุลภาค (,)");
      return null;
    }

    let sweep: SensitivityInput["sweep"];
    if (axis === "SALES_QUANTITY") {
      const parsedValues = rawTokens.map((t) => parseStrictInteger(t, MAX_QUANTITY));
      if (parsedValues.some((v) => v === null)) {
        setValidationError("จุดทดสอบจำนวนขายทุกค่าต้องเป็นจำนวนเต็มตั้งแต่ 0 ถึง 1,000,000,000");
        return null;
      }
      const values = parsedValues as number[];
      if (values.some(exceedsCompatibleStock)) {
        setValidationError("จุดทดสอบจำนวนขายต้องไม่เกินสต็อกที่สอดคล้อง");
        return null;
      }
      sweep = { axis: "SALES_QUANTITY", values };
    } else {
      const valuesSatang: string[] = [];
      for (const token of rawTokens) {
        const parsed = parseThbToSatangString(token);
        if (!parsed) {
          setValidationError("จุดทดสอบราคาหรือต้นทุนทุกค่าต้องเป็นจำนวนเงินที่ไม่ติดลบ");
          return null;
        }
        valuesSatang.push(parsed);
      }
      sweep = { axis, valuesSatang };
    }

    const input = {
      analysisType: "SENSITIVITY",
      context: {
        currency: "THB",
        taxBasis: "EX_VAT",
        horizonDays: parsedHorizon,
        productLabel: productLabel.trim() || null,
        source,
        quantityEvidence: "ASSUMPTION",
      },
      baseline: {
        unitPriceSatang: parsedPrice,
        unitCostSatang: parsedCost,
        salesQuantity: parsedQty,
        availableStock,
      },
      sweep,
      minimumGrossProfitSatang,
    };
    const validated = SensitivityInputSchema.safeParse(input);
    if (!validated.success) {
      setValidationError("ตรวจสอบราคา ต้นทุน สต็อก และจุดทดสอบให้อยู่ในช่วงที่กำหนด จุดทดสอบต้องเรียงจากน้อยไปมาก ไม่ซ้ำกัน และมีค่าฐานหนึ่งครั้ง");
      return null;
    }
    return validated.data;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (saveInFlight) return;
    const input = buildInput();
    if (!input) return;
    setValidationError(null);
    await lifecycle.evaluate(input);
  }

  const envelope = lifecycle.envelope;
  const result = envelope?.resultSnapshot.analysisType === "SENSITIVITY" ? envelope.resultSnapshot : null;

  return (
    <section aria-label="วิเคราะห์ความอ่อนไหว" hidden={!active} className="grid min-w-0 items-start gap-2.5 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
      <form onSubmit={onSubmit} className="min-w-0 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-2.5 shadow-xs lg:order-2 [@media(min-width:1024px)_and_(min-height:680px)]:sticky [@media(min-width:1024px)_and_(min-height:680px)]:top-2">
        <fieldset disabled={saveInFlight} className="m-0 min-w-0 border-0 p-0">
        <legend className="sr-only">ข้อมูลวิเคราะห์ความอ่อนไหว</legend>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[var(--px-ink)]">วิเคราะห์ความอ่อนไหว (F10)</h2>
          <DsButton type="button" variant="secondary" size="sm" disabled={saveInFlight} onClick={applyDemo} className="min-h-8 rounded-md px-2.5 py-1 text-xs">
            ใส่ข้อมูลสังเคราะห์ F10
          </DsButton>
        </div>
        <p className="mt-1 text-[11px] text-[var(--px-muted)]">
          ปรับทีละ 1 ตัวแปร (One-at-a-Time) โดยคงสมมติฐานอื่นคงที่ ไม่ใช่การพยากรณ์อุปสงค์
        </p>
        <p className="mt-1 text-[11px] text-[var(--px-muted)]" data-testid="sensitivity-semantics-note">
          จำนวนขายฐานและจุดทดสอบจำนวนขายคือยอดรวมในช่วงเวลาที่เลือก ไม่ใช่ยอดต่อวัน และระบบไม่คูณจำนวนขายตามวัน ทั้งหมดเป็นสมมติฐาน: เมื่อสต็อกสอดคล้อง จำนวนขายฐานและจุดทดสอบต้องไม่เกินสต็อก; สต็อกที่ไม่ทราบหรือไม่สอดคล้องจะไม่เป็นข้อจำกัดหรือใช้คำนวณคงเหลือ
        </p>

        <div className="mt-2.5 grid gap-2">
          <DsInput
            id="sensitivity-product-label"
            label="ชื่อสินค้า / บริบท"
            value={productLabel}
            disabled={saveInFlight}
            onChange={(e) => { setProductLabel(e.target.value); markEdited(); }}
          />
          <div className="grid grid-cols-2 gap-3">
            <DsInput
              id="sensitivity-price"
              label="ราคาขายฐาน (THB)"
              value={unitPrice}
              disabled={saveInFlight}
              onChange={(e) => { setUnitPrice(e.target.value); markEdited(); }}
            />
            <DsInput
              id="sensitivity-cost"
              label="ต้นทุนฐาน (THB)"
              value={unitCost}
              disabled={saveInFlight}
              onChange={(e) => { setUnitCost(e.target.value); markEdited(); }}
            />
          </div>
          <DsInput
            id="sensitivity-horizon"
            label="ช่วงเวลาวิเคราะห์ (1–366 วัน)"
            value={horizonDays}
            disabled={saveInFlight}
            onChange={(e) => { setHorizonDays(e.target.value); markEdited(); }}
          />
          <div className="grid grid-cols-2 gap-3">
            <DsInput
              id="sensitivity-quantity"
              label="จำนวนขายฐานรวมในช่วงเวลาที่เลือก (ชิ้น)"
              value={quantity}
              disabled={saveInFlight}
              onChange={(e) => { setQuantity(e.target.value); markEdited(); }}
            />
            <DsInput
              id="sensitivity-stock"
              label="สต็อกพร้อมขาย (เว้นว่าง=ไม่ทราบ)"
              value={stock}
              disabled={saveInFlight}
              onChange={(e) => { setStock(e.target.value); if (e.target.value.trim() === "") setStockCompatible(false); markEdited(); }}
            />
          </div>
          {stock.trim() !== "" && (
            <label className="flex items-center gap-1.5 text-[11px] text-[var(--px-muted)]">
              <input
                id="sensitivity-stock-compatible"
                type="checkbox"
                disabled={saveInFlight}
                checked={stockCompatible}
                onChange={(e) => { setStockCompatible(e.target.checked); markEdited(); }}
              />
              สต็อกใช้ได้กับช่วงเวลาและจำนวนขายนี้ (ไม่ติ๊ก = ไม่ใช้เป็นข้อจำกัดและไม่คำนวณสต็อกคงเหลือ)
            </label>
          )}

          <div>
            <label htmlFor="sensitivity-axis" className="block text-xs font-medium text-[var(--px-ink)]">
              แกนที่ต้องการทดสอบ (1 แกน)
            </label>
            <select
              id="sensitivity-axis"
              value={axis}
              disabled={saveInFlight}
              onChange={(e) => { setAxis(e.target.value as SensitivityAxis); markEdited(); }}
              className="mt-1 w-full rounded-lg border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] px-3 py-2 text-sm text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
            >
              <option value="UNIT_PRICE">ราคาขายต่อชิ้น (UNIT_PRICE)</option>
              <option value="UNIT_COST">ต้นทุนต่อชิ้น (UNIT_COST)</option>
              <option value="SALES_QUANTITY">จำนวนขายรวมในช่วงเวลา (SALES_QUANTITY)</option>
            </select>
          </div>

          <DsInput
            id="sensitivity-sweep"
            label="ค่าทดสอบ 3–21 จุด เรียงจากน้อยไปมาก (คั่นด้วย , และต้องมีค่าฐาน)"
            value={sweepText}
            disabled={saveInFlight}
            onChange={(e) => { setSweepText(e.target.value); markEdited(); }}
          />

          <DsInput
            id="sensitivity-target"
            label="เป้ากำไรขั้นต้นขั้นต่ำ (THB, เว้นว่างหากไม่กำหนด)"
            value={targetProfit}
            disabled={saveInFlight}
            onChange={(e) => { setTargetProfit(e.target.value); markEdited(); }}
          />
        </div>

        {(validationError || lifecycle.errorMessage) && (
          <p role="alert" className="mt-3 rounded-lg border border-[var(--px-negative)] bg-[var(--px-surface-raised)] p-2.5 text-xs text-[var(--px-negative-text)]">
            {validationError ?? lifecycle.errorMessage}
          </p>
        )}

        <div className="mt-4">
          <DsButton type="submit" disabled={lifecycle.loading || saveInFlight} className="w-full">
            {lifecycle.loading ? "กำลังคำนวณ..." : "คำนวณความอ่อนไหว"}
          </DsButton>
        </div>
        </fieldset>
      </form>

      <div className="min-w-0 space-y-4">
        {!result ? (
          <div className="rounded-2xl border border-dashed border-[var(--px-border-strong)] bg-[var(--px-surface)] p-6 text-sm text-[var(--px-muted)]">
            กรอกสมมติฐานฐาน เลือกแกนและจุดทดสอบ 3–21 จุด แล้วกด “คำนวณความอ่อนไหว” เพื่อดูผลลัพธ์ทางการเงินแบบแน่นอนจากระบบ
          </div>
        ) : (
          <div className="space-y-4" data-testid="sensitivity-result-content">
            <div className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[var(--px-ink)]">ผลวิเคราะห์ความอ่อนไหว</h3>
                <DsBadge tone="neutral">{AXIS_LABELS[result.axis]} · {result.points.length} จุด</DsBadge>
              </div>
              <dl className="mt-2 grid grid-cols-1 gap-2 min-[380px]:grid-cols-3">
                <div className="rounded-md border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-2">
                  <dt className="text-[11px] text-[var(--px-muted)]">กำไรขั้นต้นฐาน</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--px-ink)]" data-testid="sensitivity-baseline-gp">
                    {formatSatangToThb(result.baseline.grossProfitSatang ?? "0")}
                  </dd>
                </div>
                <div className="rounded-md border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-2">
                  <dt className="text-[11px] text-[var(--px-muted)]">อัตรากำไรฐาน</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--px-ink)]">
                    {result.baseline.grossMargin ? formatRatioPercent(result.baseline.grossMargin) : "ไม่นิยาม"}
                  </dd>
                </div>
                <div className="rounded-md border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-2">
                  <dt className="text-[11px] text-[var(--px-muted)]">เป้ากำไรขั้นต้น</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--px-ink)]">
                    {result.minimumGrossProfitSatang === null ? "ไม่ได้กำหนด" : formatSatangToThb(result.minimumGrossProfitSatang)}
                  </dd>
                </div>
              </dl>
            </div>

            <SensitivityNumericChart result={result} testId="sensitivity-chart" inspectorTestId="sensitivity-inspector" />

            <div className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-3">
              <h4 className="text-xs font-semibold text-[var(--px-ink)]">ตารางค่าแน่นอนทุกจุดทดสอบ ({result.points.length} จุด)</h4>

              {/* Mobile responsive labelled sweep rows (zero horizontal scroll) */}
              <div className="mt-2 space-y-1.5 md:hidden" aria-label="ผลความอ่อนไหวทุกจุดทดสอบสำหรับหน้าจอแคบ">
                {result.points.map((pt, idx) => (
                  <div key={idx} className={`rounded-md border p-2 text-xs ${pt.isBaseline ? "border-[var(--px-active-border)] bg-[var(--px-active-surface)]" : "border-[var(--px-border)] bg-[var(--px-surface-raised)]/50"}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold tabular-nums text-[var(--px-ink)]">
                        {formatAxisPoint(result.axis, pt.axisValue)}
                        {pt.isBaseline && <span className="ml-1 text-[var(--px-active-text)]">(ฐาน)</span>}
                      </span>
                      <DsBadge tone={pt.targetStatus === "MET" ? "profit" : pt.targetStatus === "NOT_MET" ? "negative" : "neutral"}>
                        {TARGET_STATUS_LABELS[pt.targetStatus]}
                      </DsBadge>
                    </div>
                    <dl className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] tabular-nums">
                      <div><dt className="text-[var(--px-muted)]">กำไรขั้นต้น</dt><dd className="font-medium text-[var(--px-ink)]">{formatSatangToThb(pt.result.grossProfitSatang ?? "0")}</dd></div>
                      <div><dt className="text-[var(--px-muted)]">อัตรากำไร</dt><dd className="font-medium text-[var(--px-ink)]">{pt.result.grossMargin ? formatRatioPercent(pt.result.grossMargin) : "ไม่นิยาม"}</dd></div>
                      <div><dt className="text-[var(--px-muted)]">Δ กำไรเทียบฐาน</dt><dd className="text-[var(--px-text)]">{formatSatangToThb(pt.deltaGrossProfitSatang)}</dd></div>
                      <div><dt className="text-[var(--px-muted)]">Δ อัตรากำไร (pp)</dt><dd className="text-[var(--px-text)]">{formatDeltaPp(pt.deltaMarginPercentagePoints)}</dd></div>
                      <div className="col-span-2 flex items-baseline justify-between border-t border-[var(--px-border)]/60 pt-1">
                        <dt className="text-[var(--px-muted)]">ส่วนต่างเทียบเป้า</dt>
                        <dd className="font-medium text-[var(--px-ink)]">{pt.targetHeadroomSatang === null ? "—" : formatSatangToThb(pt.targetHeadroomSatang)}</dd>
                      </div>
                    </dl>
                  </div>
                ))}
              </div>

              {/* Desktop compact table */}
              <div className="mt-2 hidden overflow-x-auto md:block" tabIndex={0}>
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--px-border)] text-[var(--px-muted)]">
                      <th className="py-1.5 pr-2.5">ค่าแกน</th>
                      <th className="py-1.5 pr-2.5">กำไรขั้นต้น</th>
                      <th className="py-1.5 pr-2.5">อัตรากำไร</th>
                      <th className="py-1.5 pr-2.5">Δ กำไรเทียบฐาน</th>
                      <th className="py-1.5 pr-2.5">Δ อัตรากำไร (pp)</th>
                      <th className="py-1.5 pr-2.5">ส่วนต่างเทียบเป้า</th>
                      <th className="py-1.5">สถานะเป้า</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.points.map((pt, idx) => (
                      <tr key={idx} className={`border-b border-[var(--px-border)] ${pt.isBaseline ? "bg-[var(--px-surface-raised)] font-semibold" : ""}`}>
                        <td className="py-1.5 pr-2.5 tabular-nums">
                          {formatAxisPoint(result.axis, pt.axisValue)}
                          {pt.isBaseline && <span className="ml-1 text-[var(--px-active-text)]">(ฐาน)</span>}
                        </td>
                        <td className="py-1.5 pr-2.5 tabular-nums">{formatSatangToThb(pt.result.grossProfitSatang ?? "0")}</td>
                        <td className="py-1.5 pr-2.5 tabular-nums">
                          {pt.result.grossMargin ? formatRatioPercent(pt.result.grossMargin) : "ไม่นิยาม"}
                        </td>
                        <td className="py-1.5 pr-2.5 tabular-nums">{formatSatangToThb(pt.deltaGrossProfitSatang)}</td>
                        <td className="py-1.5 pr-2.5 tabular-nums">{formatDeltaPp(pt.deltaMarginPercentagePoints)}</td>
                        <td className="py-1.5 pr-2.5 tabular-nums">
                          {pt.targetHeadroomSatang === null ? "—" : formatSatangToThb(pt.targetHeadroomSatang)}
                        </td>
                        <td className="py-1.5">
                          <DsBadge tone={pt.targetStatus === "MET" ? "profit" : pt.targetStatus === "NOT_MET" ? "negative" : "neutral"}>
                            {TARGET_STATUS_LABELS[pt.targetStatus]}
                          </DsBadge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {result.limitations.length > 0 && (
                <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-[var(--px-muted)]">
                  {result.limitations.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              )}
            </div>

          </div>
        )}
        <ReportSaveControl
          envelope={envelope}
          canSave={Boolean(result) && !lifecycle.loading}
          idPrefix="sensitivity"
          onEvaluationMismatch={(requestId) => {
            if (envelope?.requestId === requestId) lifecycle.invalidateDraft();
          }}
        />
      </div>
    </section>
  );
}
