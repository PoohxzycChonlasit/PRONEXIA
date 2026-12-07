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
import { useAppLocale } from "../lib/app-locale";

const AXIS_LABELS_TH: Record<SensitivityAxis, string> = {
  UNIT_PRICE: "ราคาขายต่อชิ้น (THB)",
  UNIT_COST: "ต้นทุนต่อชิ้น (THB)",
  SALES_QUANTITY: "จำนวนขายรวมในช่วงเวลา (ชิ้น)",
};

const AXIS_LABELS_EN: Record<SensitivityAxis, string> = {
  UNIT_PRICE: "Unit Price (THB)",
  UNIT_COST: "Unit Cost (THB)",
  SALES_QUANTITY: "Total Sales Quantity (units)",
};

const TARGET_STATUS_LABELS_TH: Record<"MET" | "NOT_MET" | "NOT_SELECTED", string> = {
  MET: "ถึงเป้า",
  NOT_MET: "ต่ำกว่าเป้า",
  NOT_SELECTED: "ไม่ระบุเป้า",
};

const TARGET_STATUS_LABELS_EN: Record<"MET" | "NOT_MET" | "NOT_SELECTED", string> = {
  MET: "Target Met",
  NOT_MET: "Below Target",
  NOT_SELECTED: "No Target",
};

function formatDeltaPp(delta: { numerator: string; denominator: string } | null, isTh = true) {
  if (!delta) return isTh ? "ไม่นิยาม" : "Undefined";
  const sign = BigInt(delta.numerator) > 0n ? "+" : "";
  return `${sign}${delta.numerator}/${delta.denominator} pp`;
}

function formatAxisPoint(axis: SensitivityAxis, val: string | number, isTh = true) {
  if (axis === "SALES_QUANTITY") return isTh ? `${Number(val).toLocaleString("th-TH")} ชิ้น` : `${Number(val).toLocaleString("en-US")} units`;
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
  const { isTh } = useAppLocale();
  const axisLabels = isTh ? AXIS_LABELS_TH : AXIS_LABELS_EN;
  const targetStatusLabels = isTh ? TARGET_STATUS_LABELS_TH : TARGET_STATUS_LABELS_EN;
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
  const [productLabel, setProductLabel] = useState(() => retained?.productLabel ?? (initialInput ? (initialInput.context.productLabel ?? "") : (isTh ? "เสื้อยืดรุ่นทดสอบความอ่อนไหว" : "Sensitivity Test T-Shirt")));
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
    setProductLabel(isTh ? "เสื้อยืดสังเคราะห์ F10" : "Synthetic T-Shirt F10");
    setSource("DEMO");
    markEdited();
  }

  function buildInput(): SensitivityInput | null {
    const parsedPrice = parseThbToSatangString(unitPrice);
    const parsedCost = parseThbToSatangString(unitCost);
    if (!parsedPrice || !parsedCost) {
      setValidationError(isTh ? "กรุณากรอกราคาขายและต้นทุนต่อชิ้นเป็นจำนวนเงินที่ไม่ติดลบ" : "Please enter non-negative unit price and unit cost.");
      return null;
    }
    const parsedHorizon = parseStrictInteger(horizonDays, 366);
    if (parsedHorizon === null || parsedHorizon < 1) {
      setValidationError(isTh ? "ช่วงเวลาต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 366 วัน" : "Horizon must be an integer between 1 and 366 days.");
      return null;
    }
    const parsedQty = parseStrictInteger(quantity, MAX_QUANTITY);
    if (parsedQty === null) {
      setValidationError(isTh ? "จำนวนขายฐานต้องกรอกเป็นจำนวนเต็มตั้งแต่ 0 ถึง 1,000,000,000 (เว้นว่างไม่ได้)" : "Baseline sales quantity must be an integer between 0 and 1,000,000,000 (required).");
      return null;
    }
    let availableStock: { units: number; compatible: boolean } | null = null;
    if (stock.trim() !== "") {
      const parsedStock = parseStrictInteger(stock, MAX_QUANTITY);
      if (parsedStock === null) {
        setValidationError(isTh ? "สต็อกพร้อมขายต้องเป็นจำนวนเต็มไม่ติดลบ หรือเว้นว่างหากไม่ทราบ" : "Available stock must be a non-negative integer, or left blank if unknown.");
        return null;
      }
      availableStock = { units: parsedStock, compatible: stockCompatible };
    }
    const exceedsCompatibleStock = (qty: number) => availableStock?.compatible === true && qty > availableStock.units;
    if (exceedsCompatibleStock(parsedQty)) {
      setValidationError(isTh ? "จำนวนขายที่สมมติต้องไม่เกินสต็อกที่สอดคล้อง" : "Assumed sales quantity must not exceed compatible stock.");
      return null;
    }
    let minimumGrossProfitSatang: string | null = null;
    if (targetProfit.trim() !== "") {
      const parsedTarget = parseSignedThbToSatangString(targetProfit);
      if (!parsedTarget) {
        setValidationError(isTh ? "เป้ากำไรขั้นต้นต้องเป็นตัวเลขที่ถูกต้อง (รองรับ 0 และค่าติดลบ)" : "Gross profit target must be a valid number (0 and negative values allowed).");
        return null;
      }
      minimumGrossProfitSatang = parsedTarget;
    }

    const rawTokens = sweepText.split(",").map((s) => s.trim());
    if (rawTokens.some((token) => token.length === 0)) {
      setValidationError(isTh ? "กรุณากรอกจุดทดสอบทุกช่องให้ครบ คั่นค่าด้วยเครื่องหมายจุลภาค และอย่าเว้นค่าระหว่างเครื่องหมาย" : "Please fill all sweep points separated by commas with no empty entries.");
      return null;
    }
    if (rawTokens.length < 3 || rawTokens.length > 21) {
      setValidationError(isTh ? "กรุณาระบุค่าที่จะทดสอบระหว่าง 3 ถึง 21 จุด คั่นด้วยเครื่องหมายจุลภาค (,)" : "Please specify between 3 and 21 sweep points separated by commas (,).");
      return null;
    }

    let sweep: SensitivityInput["sweep"];
    if (axis === "SALES_QUANTITY") {
      const parsedValues = rawTokens.map((t) => parseStrictInteger(t, MAX_QUANTITY));
      if (parsedValues.some((v) => v === null)) {
        setValidationError(isTh ? "จุดทดสอบจำนวนขายทุกค่าต้องเป็นจำนวนเต็มตั้งแต่ 0 ถึง 1,000,000,000" : "All sales quantity sweep points must be integers between 0 and 1,000,000,000.");
        return null;
      }
      const values = parsedValues as number[];
      if (values.some(exceedsCompatibleStock)) {
        setValidationError(isTh ? "จุดทดสอบจำนวนขายต้องไม่เกินสต็อกที่สอดคล้อง" : "Sales quantity sweep points must not exceed compatible stock.");
        return null;
      }
      sweep = { axis: "SALES_QUANTITY", values };
    } else {
      const valuesSatang: string[] = [];
      for (const token of rawTokens) {
        const parsed = parseThbToSatangString(token);
        if (!parsed) {
          setValidationError(isTh ? "จุดทดสอบราคาหรือต้นทุนทุกค่าต้องเป็นจำนวนเงินที่ไม่ติดลบ" : "All price or cost sweep points must be non-negative amounts.");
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
      setValidationError(isTh ? "ตรวจสอบราคา ต้นทุน สต็อก และจุดทดสอบให้อยู่ในช่วงที่กำหนด จุดทดสอบต้องเรียงจากน้อยไปมาก ไม่ซ้ำกัน และมีค่าฐานหนึ่งครั้ง" : "Check price, cost, stock, and sweep points are within bounds. Sweep points must be strictly ascending, unique, and include the baseline value once.");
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
    <section aria-label={isTh ? "วิเคราะห์ความอ่อนไหว" : "Sensitivity Analysis"} hidden={!active} className="grid min-w-0 items-start gap-2.5 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
      <form onSubmit={onSubmit} className="min-w-0 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-2.5 shadow-xs lg:order-2 [@media(min-width:1024px)_and_(min-height:680px)]:sticky [@media(min-width:1024px)_and_(min-height:680px)]:top-2">
        <fieldset disabled={saveInFlight} className="m-0 min-w-0 border-0 p-0">
        <legend className="sr-only">{isTh ? "ข้อมูลวิเคราะห์ความอ่อนไหว" : "Sensitivity analysis inputs"}</legend>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[var(--px-ink)]">{isTh ? "วิเคราะห์ความอ่อนไหว (F10)" : "Sensitivity Analysis (F10)"}</h2>
          <DsButton type="button" variant="secondary" size="sm" disabled={saveInFlight} onClick={applyDemo} className="min-h-8 rounded-md px-2.5 py-1 text-xs">
            {isTh ? "ใส่ข้อมูลสังเคราะห์ F10" : "Load Synthetic Demo F10"}
          </DsButton>
        </div>
        <p className="mt-1 text-[11px] text-[var(--px-muted)]">
          {isTh ? "ปรับทีละ 1 ตัวแปร (One-at-a-Time) โดยคงสมมติฐานอื่นคงที่ ไม่ใช่การพยากรณ์อุปสงค์" : "Varies one variable at a time (One-at-a-Time) while holding other assumptions fixed. Not a demand forecast."}
        </p>
        <p className="mt-1 text-[11px] text-[var(--px-muted)]" data-testid="sensitivity-semantics-note">
          {isTh
            ? "จำนวนขายฐานและจุดทดสอบจำนวนขายคือยอดรวมในช่วงเวลาที่เลือก ไม่ใช่ยอดต่อวัน และระบบไม่คูณจำนวนขายตามวัน ทั้งหมดเป็นสมมติฐาน: เมื่อสต็อกสอดคล้อง จำนวนขายฐานและจุดทดสอบต้องไม่เกินสต็อก; สต็อกที่ไม่ทราบหรือไม่สอดคล้องจะไม่เป็นข้อจำกัดหรือใช้คำนวณคงเหลือ"
            : "Baseline sales quantity and quantity sweep points are totals over the selected horizon, not daily rates, and are not multiplied by days. All values are assumptions: when stock is compatible, baseline and sweep quantities must not exceed stock; unknown or incompatible stock is not used as a constraint or to compute remaining stock."}
        </p>

        <div className="mt-2.5 grid gap-2">
          <DsInput
            id="sensitivity-product-label"
            label={isTh ? "ชื่อสินค้า / บริบท" : "Product / Context"}
            value={productLabel}
            disabled={saveInFlight}
            onChange={(e) => { setProductLabel(e.target.value); markEdited(); }}
          />
          <div className="grid grid-cols-2 gap-3">
            <DsInput
              id="sensitivity-price"
              label={isTh ? "ราคาขายฐาน (THB)" : "Baseline Price (THB)"}
              value={unitPrice}
              disabled={saveInFlight}
              onChange={(e) => { setUnitPrice(e.target.value); markEdited(); }}
            />
            <DsInput
              id="sensitivity-cost"
              label={isTh ? "ต้นทุนฐาน (THB)" : "Baseline Cost (THB)"}
              value={unitCost}
              disabled={saveInFlight}
              onChange={(e) => { setUnitCost(e.target.value); markEdited(); }}
            />
          </div>
          <DsInput
            id="sensitivity-horizon"
            label={isTh ? "ช่วงเวลาวิเคราะห์ (1–366 วัน)" : "Analysis Horizon (1–366 days)"}
            value={horizonDays}
            disabled={saveInFlight}
            onChange={(e) => { setHorizonDays(e.target.value); markEdited(); }}
          />
          <div className="grid grid-cols-2 gap-3">
            <DsInput
              id="sensitivity-quantity"
              label={isTh ? "จำนวนขายฐานรวมในช่วงเวลาที่เลือก (ชิ้น)" : "Baseline Total Sales Quantity (units)"}
              value={quantity}
              disabled={saveInFlight}
              onChange={(e) => { setQuantity(e.target.value); markEdited(); }}
            />
            <DsInput
              id="sensitivity-stock"
              label={isTh ? "สต็อกพร้อมขาย (เว้นว่าง=ไม่ทราบ)" : "Available Stock (blank = unknown)"}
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
              {isTh ? "สต็อกใช้ได้กับช่วงเวลาและจำนวนขายนี้ (ไม่ติ๊ก = ไม่ใช้เป็นข้อจำกัดและไม่คำนวณสต็อกคงเหลือ)" : "Stock is compatible with this horizon and quantity (unchecked = not used as constraint or remaining stock)"}
            </label>
          )}

          <div>
            <label htmlFor="sensitivity-axis" className="block text-xs font-medium text-[var(--px-ink)]">
              {isTh ? "แกนที่ต้องการทดสอบ (1 แกน)" : "Sweep Axis (1 variable)"}
            </label>
            <select
              id="sensitivity-axis"
              value={axis}
              disabled={saveInFlight}
              onChange={(e) => { setAxis(e.target.value as SensitivityAxis); markEdited(); }}
              className="mt-1 w-full rounded-lg border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] px-3 py-2 text-sm text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
            >
              <option value="UNIT_PRICE">{isTh ? "ราคาขายต่อชิ้น (UNIT_PRICE)" : "Unit Price (UNIT_PRICE)"}</option>
              <option value="UNIT_COST">{isTh ? "ต้นทุนต่อชิ้น (UNIT_COST)" : "Unit Cost (UNIT_COST)"}</option>
              <option value="SALES_QUANTITY">{isTh ? "จำนวนขายรวมในช่วงเวลา (SALES_QUANTITY)" : "Total Sales Quantity (SALES_QUANTITY)"}</option>
            </select>
          </div>

          <DsInput
            id="sensitivity-sweep"
            label={isTh ? "ค่าทดสอบ 3–21 จุด เรียงจากน้อยไปมาก (คั่นด้วย , และต้องมีค่าฐาน)" : "3–21 ascending sweep points (comma-separated, must include baseline)"}
            value={sweepText}
            disabled={saveInFlight}
            onChange={(e) => { setSweepText(e.target.value); markEdited(); }}
          />

          <DsInput
            id="sensitivity-target"
            label={isTh ? "เป้ากำไรขั้นต้นขั้นต่ำ (THB, เว้นว่างหากไม่กำหนด)" : "Min. Gross Profit Target (THB, optional)"}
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
            {lifecycle.loading ? (isTh ? "กำลังคำนวณ..." : "Calculating...") : (isTh ? "คำนวณความอ่อนไหว" : "Run Sensitivity Analysis")}
          </DsButton>
        </div>
        </fieldset>
      </form>

      <div className="min-w-0 space-y-4">
        {!result ? (
          <div className="rounded-2xl border border-dashed border-[var(--px-border-strong)] bg-[var(--px-surface)] p-6 text-sm text-[var(--px-muted)]">
            {isTh
              ? "กรอกสมมติฐานฐาน เลือกแกนและจุดทดสอบ 3–21 จุด แล้วกด “คำนวณความอ่อนไหว” เพื่อดูผลลัพธ์ทางการเงินแบบแน่นอนจากระบบ"
              : "Enter baseline assumptions, choose an axis and 3–21 sweep points, then click “Run Sensitivity Analysis” to view exact financial results."}
          </div>
        ) : (
          <div className="space-y-4" data-testid="sensitivity-result-content">
            <div className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[var(--px-ink)]">{isTh ? "ผลวิเคราะห์ความอ่อนไหว" : "Sensitivity Analysis Results"}</h3>
                <DsBadge tone="neutral">{axisLabels[result.axis]} · {result.points.length} {isTh ? "จุด" : "points"}</DsBadge>
              </div>
              <dl className="mt-2 grid grid-cols-1 gap-2 min-[380px]:grid-cols-3">
                <div className="rounded-md border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-2">
                  <dt className="text-[11px] text-[var(--px-muted)]">{isTh ? "กำไรขั้นต้นฐาน" : "Baseline Gross Profit"}</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--px-ink)]" data-testid="sensitivity-baseline-gp">
                    {formatSatangToThb(result.baseline.grossProfitSatang ?? "0")}
                  </dd>
                </div>
                <div className="rounded-md border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-2">
                  <dt className="text-[11px] text-[var(--px-muted)]">{isTh ? "อัตรากำไรฐาน" : "Baseline Gross Margin"}</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--px-ink)]">
                    {result.baseline.grossMargin ? formatRatioPercent(result.baseline.grossMargin) : (isTh ? "ไม่นิยาม" : "Undefined")}
                  </dd>
                </div>
                <div className="rounded-md border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-2">
                  <dt className="text-[11px] text-[var(--px-muted)]">{isTh ? "เป้ากำไรขั้นต้น" : "Gross Profit Target"}</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--px-ink)]">
                    {result.minimumGrossProfitSatang === null ? (isTh ? "ไม่ได้กำหนด" : "Not set") : formatSatangToThb(result.minimumGrossProfitSatang)}
                  </dd>
                </div>
              </dl>
            </div>

            <SensitivityNumericChart result={result} testId="sensitivity-chart" inspectorTestId="sensitivity-inspector" />

            <div className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-3">
              <h4 className="text-xs font-semibold text-[var(--px-ink)]">{isTh ? `ตารางค่าแน่นอนทุกจุดทดสอบ (${result.points.length} จุด)` : `Exact Values Across All Sweep Points (${result.points.length} points)`}</h4>

              {/* Mobile responsive labelled sweep rows (zero horizontal scroll) */}
              <div className="mt-2 space-y-1.5 md:hidden" aria-label={isTh ? "ผลความอ่อนไหวทุกจุดทดสอบสำหรับหน้าจอแคบ" : "Sensitivity sweep results for narrow screens"}>
                {result.points.map((pt, idx) => (
                  <div key={idx} className={`rounded-md border p-2 text-xs ${pt.isBaseline ? "border-[var(--px-active-border)] bg-[var(--px-active-surface)]" : "border-[var(--px-border)] bg-[var(--px-surface-raised)]/50"}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold tabular-nums text-[var(--px-ink)]">
                        {formatAxisPoint(result.axis, pt.axisValue, isTh)}
                        {pt.isBaseline && <span className="ml-1 text-[var(--px-active-text)]">{isTh ? "(ฐาน)" : "(Baseline)"}</span>}
                      </span>
                      <DsBadge tone={pt.targetStatus === "MET" ? "profit" : pt.targetStatus === "NOT_MET" ? "negative" : "neutral"}>
                        {targetStatusLabels[pt.targetStatus]}
                      </DsBadge>
                    </div>
                    <dl className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] tabular-nums">
                      <div><dt className="text-[var(--px-muted)]">{isTh ? "กำไรขั้นต้น" : "Gross Profit"}</dt><dd className="font-medium text-[var(--px-ink)]">{formatSatangToThb(pt.result.grossProfitSatang ?? "0")}</dd></div>
                      <div><dt className="text-[var(--px-muted)]">{isTh ? "อัตรากำไร" : "Gross Margin"}</dt><dd className="font-medium text-[var(--px-ink)]">{pt.result.grossMargin ? formatRatioPercent(pt.result.grossMargin) : (isTh ? "ไม่นิยาม" : "Undefined")}</dd></div>
                      <div><dt className="text-[var(--px-muted)]">{isTh ? "Δ กำไรเทียบฐาน" : "Δ Profit vs Baseline"}</dt><dd className="text-[var(--px-text)]">{formatSatangToThb(pt.deltaGrossProfitSatang)}</dd></div>
                      <div><dt className="text-[var(--px-muted)]">{isTh ? "Δ อัตรากำไร (pp)" : "Δ Margin (pp)"}</dt><dd className="text-[var(--px-text)]">{formatDeltaPp(pt.deltaMarginPercentagePoints, isTh)}</dd></div>
                      <div className="col-span-2 flex items-baseline justify-between border-t border-[var(--px-border)]/60 pt-1">
                        <dt className="text-[var(--px-muted)]">{isTh ? "ส่วนต่างเทียบเป้า" : "Target Headroom"}</dt>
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
                      <th className="py-1.5 pr-2.5">{isTh ? "ค่าแกน" : "Axis Value"}</th>
                      <th className="py-1.5 pr-2.5">{isTh ? "กำไรขั้นต้น" : "Gross Profit"}</th>
                      <th className="py-1.5 pr-2.5">{isTh ? "อัตรากำไร" : "Gross Margin"}</th>
                      <th className="py-1.5 pr-2.5">{isTh ? "Δ กำไรเทียบฐาน" : "Δ Profit vs Baseline"}</th>
                      <th className="py-1.5 pr-2.5">{isTh ? "Δ อัตรากำไร (pp)" : "Δ Margin (pp)"}</th>
                      <th className="py-1.5 pr-2.5">{isTh ? "ส่วนต่างเทียบเป้า" : "Target Headroom"}</th>
                      <th className="py-1.5">{isTh ? "สถานะเป้า" : "Target Status"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.points.map((pt, idx) => (
                      <tr key={idx} className={`border-b border-[var(--px-border)] ${pt.isBaseline ? "bg-[var(--px-surface-raised)] font-semibold" : ""}`}>
                        <td className="py-1.5 pr-2.5 tabular-nums">
                          {formatAxisPoint(result.axis, pt.axisValue, isTh)}
                          {pt.isBaseline && <span className="ml-1 text-[var(--px-active-text)]">{isTh ? "(ฐาน)" : "(Baseline)"}</span>}
                        </td>
                        <td className="py-1.5 pr-2.5 tabular-nums">{formatSatangToThb(pt.result.grossProfitSatang ?? "0")}</td>
                        <td className="py-1.5 pr-2.5 tabular-nums">
                          {pt.result.grossMargin ? formatRatioPercent(pt.result.grossMargin) : (isTh ? "ไม่นิยาม" : "Undefined")}
                        </td>
                        <td className="py-1.5 pr-2.5 tabular-nums">{formatSatangToThb(pt.deltaGrossProfitSatang)}</td>
                        <td className="py-1.5 pr-2.5 tabular-nums">{formatDeltaPp(pt.deltaMarginPercentagePoints, isTh)}</td>
                        <td className="py-1.5 pr-2.5 tabular-nums">
                          {pt.targetHeadroomSatang === null ? "—" : formatSatangToThb(pt.targetHeadroomSatang)}
                        </td>
                        <td className="py-1.5">
                          <DsBadge tone={pt.targetStatus === "MET" ? "profit" : pt.targetStatus === "NOT_MET" ? "negative" : "neutral"}>
                            {targetStatusLabels[pt.targetStatus]}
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
