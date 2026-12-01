"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { EvaluationEnvelope, EvaluationResult, SensitivityAxis, SensitivityInput } from "@pronexia/contracts";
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

type SensitivityResult = Extract<EvaluationResult, { analysisType: "SENSITIVITY" }>;

const AXIS_LABELS: Record<SensitivityAxis, string> = {
  UNIT_PRICE: "ราคาขายต่อชิ้น (THB)",
  UNIT_COST: "ต้นทุนต่อชิ้น (THB)",
  SALES_QUANTITY: "จำนวนขาย (ชิ้น)",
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

function SensitivityChart({ result }: { result: SensitivityResult }) {
  const gps = result.points.map((p) => Number(BigInt(p.result.grossProfitSatang ?? "0")) / 100);
  const minVal = Math.min(0, ...gps);
  const maxVal = Math.max(0, ...gps, minVal + 1);
  const span = maxVal - minVal || 1;
  const width = 560;
  const height = 180;
  const padX = 28;
  const padY = 18;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;
  const yFor = (v: number) => padY + plotH - ((v - minVal) / span) * plotH;
  const zeroY = yFor(0);
  const coords = result.points.map((p, idx) => {
    const x = padX + (result.points.length === 1 ? plotW / 2 : (idx / (result.points.length - 1)) * plotW);
    const y = yFor(gps[idx]);
    return { x, y, isBaseline: p.isBaseline, status: p.targetStatus };
  });
  const pathD = coords.map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(" ");
  const targetNum = result.minimumGrossProfitSatang !== null ? Number(BigInt(result.minimumGrossProfitSatang)) / 100 : null;
  const targetY = targetNum !== null && targetNum >= minVal && targetNum <= maxVal ? yFor(targetNum) : null;

  return (
    <figure className="min-w-0 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-4" data-testid="sensitivity-chart">
      <figcaption className="text-sm font-semibold text-[var(--px-ink)]">
        กราฟความอ่อนไหวของกำไรขั้นต้น ({AXIS_LABELS[result.axis]})
      </figcaption>
      <p className="mt-1 text-xs text-[var(--px-muted)]">
        พิกัดกราฟใช้เพื่อแสดงแนวโน้มเท่านั้น ค่าทางการเงินที่เป็นทางการทั้งหมดอ้างอิงจากตารางค่าแน่นอนด้านล่าง
      </p>
      <div className="mt-3 overflow-x-auto" tabIndex={0} role="img" aria-label={`กราฟความอ่อนไหว ${result.points.length} จุด ตามแกน ${AXIS_LABELS[result.axis]}`}>
        <svg viewBox={`0 0 ${width} ${height}`} className="h-44 w-full min-w-[280px]">
          <line x1={padX} y1={zeroY} x2={width - padX} y2={zeroY} stroke="var(--px-border-strong)" strokeDasharray="4 4" />
          {targetY !== null && (
            <line x1={padX} y1={targetY} x2={width - padX} y2={targetY} stroke="var(--px-citron)" strokeWidth="2" strokeDasharray="6 3" />
          )}
          <path d={pathD} fill="none" stroke="var(--px-forest)" strokeWidth="2.5" />
          {coords.map((c, idx) => (
            <circle
              key={idx}
              cx={c.x}
              cy={c.y}
              r={c.isBaseline ? 5.5 : 3.5}
              fill={c.isBaseline ? "var(--px-citron)" : c.status === "NOT_MET" ? "var(--px-negative)" : "var(--px-forest)"}
              stroke="var(--px-surface)"
              strokeWidth="1.5"
            />
          ))}
        </svg>
      </div>
    </figure>
  );
}

interface RetainedSensitivityState {
  unitPrice: string;
  unitCost: string;
  quantity: string;
  stock: string;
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
  const { setDraftDirty, transferRevision, getRetainedPanel, setRetainedPanel } = useDraftTransfer();
  const retained = getRetainedPanel<RetainedSensitivityState>("SENSITIVITY");
  const mountRevisionRef = useRef(transferRevision);

  const [unitPrice, setUnitPrice] = useState(() => retained?.unitPrice ?? (initialInput ? formatSatangInput(initialInput.baseline.unitPriceSatang) : "2000"));
  const [unitCost, setUnitCost] = useState(() => retained?.unitCost ?? (initialInput ? (initialInput.baseline.unitCostSatang === null ? "" : formatSatangInput(initialInput.baseline.unitCostSatang)) : "1300"));
  const [quantity, setQuantity] = useState(() => retained?.quantity ?? (initialInput ? String(initialInput.baseline.salesQuantity) : "100"));
  const [stock, setStock] = useState(() => retained?.stock ?? (initialInput ? (initialInput.baseline.availableStock ? String(initialInput.baseline.availableStock.units) : "") : "150"));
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
    unitPrice, unitCost, quantity, stock, axis, sweepText, targetProfit, productLabel, source, envelope: lifecycle.envelope,
  });
  useEffect(() => {
    latestRef.current = { unitPrice, unitCost, quantity, stock, axis, sweepText, targetProfit, productLabel, source, envelope: lifecycle.envelope };
  }, [unitPrice, unitCost, quantity, stock, axis, sweepText, targetProfit, productLabel, source, lifecycle.envelope]);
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
    setUnitPrice("2000");
    setUnitCost("1300");
    setQuantity("100");
    setStock("150");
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
    const parsedQty = Number(quantity.trim());
    if (!Number.isInteger(parsedQty) || parsedQty < 0 || parsedQty > 1_000_000_000) {
      setValidationError("จำนวนขายต้องเป็นจำนวนเต็มตั้งแต่ 0 ถึง 1,000,000,000");
      return null;
    }
    let availableStock: { units: number; compatible: boolean } | null = null;
    if (stock.trim() !== "") {
      const parsedStock = Number(stock.trim());
      if (!Number.isInteger(parsedStock) || parsedStock < 0 || parsedStock > 1_000_000_000) {
        setValidationError("สต็อกพร้อมขายต้องเป็นจำนวนเต็มไม่ติดลบ หรือเว้นว่างหากไม่ทราบ");
        return null;
      }
      availableStock = { units: parsedStock, compatible: true };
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

    const rawTokens = sweepText
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (rawTokens.length < 3 || rawTokens.length > 21) {
      setValidationError("กรุณาระบุค่าที่จะทดสอบระหว่าง 3 ถึง 21 จุด คั่นด้วยเครื่องหมายจุลภาค (,)");
      return null;
    }

    let sweep: SensitivityInput["sweep"];
    if (axis === "SALES_QUANTITY") {
      const values = rawTokens.map((t) => Number(t));
      if (values.some((v) => !Number.isInteger(v) || v < 0 || v > 1_000_000_000)) {
        setValidationError("จุดทดสอบจำนวนขายทุกค่าต้องเป็นจำนวนเต็มตั้งแต่ 0 ถึง 1,000,000,000");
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

    return {
      analysisType: "SENSITIVITY",
      context: {
        currency: "THB",
        taxBasis: "EX_VAT",
        horizonDays: 30,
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
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const input = buildInput();
    if (!input) return;
    setValidationError(null);
    await lifecycle.evaluate(input);
  }

  const envelope = lifecycle.envelope;
  const result = envelope?.resultSnapshot.analysisType === "SENSITIVITY" ? envelope.resultSnapshot : null;

  return (
    <section aria-label="วิเคราะห์ความอ่อนไหว" hidden={!active} className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] items-start">
      <form onSubmit={onSubmit} className="min-w-0 rounded-2xl border border-[var(--px-border)] bg-[var(--px-surface)] p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[var(--px-ink)]">วิเคราะห์ความอ่อนไหว (F10)</h2>
          <DsButton type="button" variant="secondary" disabled={false} onClick={applyDemo}>
            ใส่ข้อมูลสังเคราะห์ F10
          </DsButton>
        </div>
        <p className="mt-1 text-xs text-[var(--px-muted)]">
          ปรับเปลี่ยนทีละ 1 ตัวแปรแบบกำหนดแน่นอน (One-at-a-Time) โดยคงสมมติฐานอื่นไว้คงที่ ไม่ใช่การพยากรณ์อุปสงค์
        </p>

        <div className="mt-4 grid gap-3">
          <DsInput
            id="sensitivity-product-label"
            label="ชื่อสินค้า / บริบท"
            value={productLabel}
            disabled={false}
            onChange={(e) => { setProductLabel(e.target.value); markEdited(); }}
          />
          <div className="grid grid-cols-2 gap-3">
            <DsInput
              id="sensitivity-price"
              label="ราคาขายฐาน (THB)"
              value={unitPrice}
              disabled={false}
              onChange={(e) => { setUnitPrice(e.target.value); markEdited(); }}
            />
            <DsInput
              id="sensitivity-cost"
              label="ต้นทุนฐาน (THB)"
              value={unitCost}
              disabled={false}
              onChange={(e) => { setUnitCost(e.target.value); markEdited(); }}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <DsInput
              id="sensitivity-quantity"
              label="จำนวนขายฐาน (ชิ้น)"
              value={quantity}
              disabled={false}
              onChange={(e) => { setQuantity(e.target.value); markEdited(); }}
            />
            <DsInput
              id="sensitivity-stock"
              label="สต็อกพร้อมขาย (เว้นว่าง=ไม่ทราบ)"
              value={stock}
              disabled={false}
              onChange={(e) => { setStock(e.target.value); markEdited(); }}
            />
          </div>

          <div>
            <label htmlFor="sensitivity-axis" className="block text-xs font-medium text-[var(--px-ink)]">
              แกนที่ต้องการทดสอบ (1 แกน)
            </label>
            <select
              id="sensitivity-axis"
              value={axis}
              disabled={false}
              onChange={(e) => { setAxis(e.target.value as SensitivityAxis); markEdited(); }}
              className="mt-1 w-full rounded-lg border border-[var(--px-border-strong)] bg-[var(--px-surface)] px-3 py-2 text-sm text-[var(--px-ink)]"
            >
              <option value="UNIT_PRICE">ราคาขายต่อชิ้น (UNIT_PRICE)</option>
              <option value="UNIT_COST">ต้นทุนต่อชิ้น (UNIT_COST)</option>
              <option value="SALES_QUANTITY">จำนวนขาย (SALES_QUANTITY)</option>
            </select>
          </div>

          <DsInput
            id="sensitivity-sweep"
            label="ค่าทดสอบ 3–21 จุด เรียงจากน้อยไปมาก (คั่นด้วย , และต้องมีค่าฐาน)"
            value={sweepText}
            disabled={false}
            onChange={(e) => { setSweepText(e.target.value); markEdited(); }}
          />

          <DsInput
            id="sensitivity-target"
            label="เป้ากำไรขั้นต้นขั้นต่ำ (THB, เว้นว่างหากไม่กำหนด)"
            value={targetProfit}
            disabled={false}
            onChange={(e) => { setTargetProfit(e.target.value); markEdited(); }}
          />
        </div>

        {(validationError || lifecycle.errorMessage) && (
          <p role="alert" className="mt-3 rounded-lg border border-[var(--px-negative)] bg-[var(--px-surface-raised)] p-2.5 text-xs text-[var(--px-negative-text)]">
            {validationError ?? lifecycle.errorMessage}
          </p>
        )}

        <div className="mt-4">
          <DsButton type="submit" disabled={lifecycle.loading} className="w-full">
            {lifecycle.loading ? "กำลังคำนวณ..." : "คำนวณความอ่อนไหว"}
          </DsButton>
        </div>
      </form>

      <div className="min-w-0 space-y-4">
        {!result ? (
          <div className="rounded-2xl border border-dashed border-[var(--px-border-strong)] bg-[var(--px-surface)] p-6 text-sm text-[var(--px-muted)]">
            กรอกสมมติฐานฐาน เลือกแกนและจุดทดสอบ 3–21 จุด แล้วกด “คำนวณความอ่อนไหว” เพื่อดูผลลัพธ์ทางการเงินแบบแน่นอนจากระบบ
          </div>
        ) : (
          <div className="space-y-4" data-testid="sensitivity-result-content">
            <div className="rounded-2xl border border-[var(--px-border)] bg-[var(--px-surface)] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-[var(--px-ink)]">ผลวิเคราะห์ความอ่อนไหว</h3>
                <DsBadge tone="neutral">{AXIS_LABELS[result.axis]} · {result.points.length} จุด</DsBadge>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-3">
                  <dt className="text-xs text-[var(--px-muted)]">กำไรขั้นต้นฐาน</dt>
                  <dd className="mt-1 font-semibold tabular-nums text-[var(--px-ink)]" data-testid="sensitivity-baseline-gp">
                    {formatSatangToThb(result.baseline.grossProfitSatang ?? "0")}
                  </dd>
                </div>
                <div className="rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-3">
                  <dt className="text-xs text-[var(--px-muted)]">อัตรากำไรขั้นต้นฐาน</dt>
                  <dd className="mt-1 font-semibold tabular-nums text-[var(--px-ink)]">
                    {result.baseline.grossMargin ? formatRatioPercent(result.baseline.grossMargin) : "ไม่นิยาม"}
                  </dd>
                </div>
                <div className="rounded-xl border border-[var(--px-border)] bg-[var(--px-surface-raised)] p-3">
                  <dt className="text-xs text-[var(--px-muted)]">เป้ากำไรขั้นต้น</dt>
                  <dd className="mt-1 font-semibold tabular-nums text-[var(--px-ink)]">
                    {result.minimumGrossProfitSatang === null ? "ไม่ได้กำหนด" : formatSatangToThb(result.minimumGrossProfitSatang)}
                  </dd>
                </div>
              </dl>
            </div>

            <SensitivityChart result={result} />

            <div className="rounded-2xl border border-[var(--px-border)] bg-[var(--px-surface)] p-5">
              <h4 className="text-sm font-semibold text-[var(--px-ink)]">ตารางค่าแน่นอนทุกจุดทดสอบ</h4>
              <div className="mt-3 overflow-x-auto" tabIndex={0}>
                <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--px-border)] text-[var(--px-muted)]">
                      <th className="py-2 pr-3">ค่าแกน</th>
                      <th className="py-2 pr-3">กำไรขั้นต้น</th>
                      <th className="py-2 pr-3">อัตรากำไร</th>
                      <th className="py-2 pr-3">Δ กำไรเทียบฐาน</th>
                      <th className="py-2 pr-3">Δ อัตรากำไร (pp)</th>
                      <th className="py-2 pr-3">ส่วนต่างเทียบเป้า</th>
                      <th className="py-2">สถานะเป้า</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.points.map((pt, idx) => (
                      <tr key={idx} className={`border-b border-[var(--px-border)] ${pt.isBaseline ? "bg-[var(--px-surface-raised)] font-semibold" : ""}`}>
                        <td className="py-2 pr-3 tabular-nums">
                          {formatAxisPoint(result.axis, pt.axisValue)}
                          {pt.isBaseline && <span className="ml-1 text-[var(--px-forest)]">(ฐาน)</span>}
                        </td>
                        <td className="py-2 pr-3 tabular-nums">{formatSatangToThb(pt.result.grossProfitSatang ?? "0")}</td>
                        <td className="py-2 pr-3 tabular-nums">
                          {pt.result.grossMargin ? formatRatioPercent(pt.result.grossMargin) : "ไม่นิยาม"}
                        </td>
                        <td className="py-2 pr-3 tabular-nums">{formatSatangToThb(pt.deltaGrossProfitSatang)}</td>
                        <td className="py-2 pr-3 tabular-nums">{formatDeltaPp(pt.deltaMarginPercentagePoints)}</td>
                        <td className="py-2 pr-3 tabular-nums">
                          {pt.targetHeadroomSatang === null ? "—" : formatSatangToThb(pt.targetHeadroomSatang)}
                        </td>
                        <td className="py-2">
                          <DsBadge tone={pt.targetStatus === "MET" ? "forest" : pt.targetStatus === "NOT_MET" ? "negative" : "neutral"}>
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

            <ReportSaveControl
              envelope={envelope}
              canSave={Boolean(result) && !lifecycle.loading}
              idPrefix="sensitivity"
              onEvaluationMismatch={(requestId) => {
                if (envelope?.requestId === requestId) lifecycle.invalidateDraft();
              }}
            />
          </div>
        )}
      </div>
    </section>
  );
}
