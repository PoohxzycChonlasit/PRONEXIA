"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ExperimentRecordSchema, type EvaluationInput, type ExperimentRecord } from "@pronexia/contracts";
import { useDraftTransfer } from "./DraftTransfer";
import { formatExactPercentagePoints, formatFeasibilityBounds, formatFeasibilityNote, formatFeasibilityStatus, formatPercentagePoints, formatRatioPercent, formatSatangToThb } from "../lib/format";
import { DsButton } from "./ds/primitives";
import {
  ComparisonVarianceChart,
  FinancialCompositionBar,
  InventoryBalanceBar,
  PriceIntervalVisualizer,
  QuantityBoundsVisualizer,
  SensitivityNumericChart,
} from "./ds/FinancialCharts";

const timestamp = new Intl.DateTimeFormat("th-TH", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Bangkok" });

function stockDescription(stock: { units: number; compatible: boolean } | null) {
  if (!stock) return "ไม่ระบุ";
  return `${stock.units.toLocaleString("th-TH")} ชิ้น · ${stock.compatible ? "สต็อกสอดคล้องกับจำนวนขาย" : "สต็อกไม่สอดคล้องกับจำนวนขาย"}`;
}

function comparisonPriceIntent(input: Extract<EvaluationInput, { analysisType: "COMPARISON" }>) {
  const pricing = input.scenario.pricing;
  if (pricing.type === "DIRECT") return `กำหนดราคาเอง · ${formatSatangToThb(pricing.unitPriceSatang)}`;
  const percent = (pricing.basisPoints / 100).toFixed(2).replace(/\.?0+$/, "");
  return `กำหนดส่วนลด · ${percent}%`;
}

function Metric({ label, value, valueClassName }: { label: string; value: string; valueClassName?: string }) {
  return (
    <div className="min-w-0 border-b border-[var(--px-border)] py-1.5">
      <dt className="text-xs text-[var(--px-muted)]">{label}</dt>
      <dd className={`mt-0.5 break-words text-[13px] font-semibold tabular-nums ${valueClassName ?? "text-[var(--px-ink)]"}`}>{value}</dd>
    </div>
  );
}

function LeadMetric({ label, value, valueClassName }: { label: string; value: string; valueClassName?: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-[var(--px-border)] border-t-2 border-t-[var(--px-forest)] bg-[var(--px-surface-raised)] p-2.5 sm:p-3">
      <dt className="text-xs text-[var(--px-muted)]">{label}</dt>
      <dd className={`mt-1 whitespace-nowrap text-lg font-semibold tabular-nums sm:text-xl ${valueClassName ?? "text-[var(--px-ink)]"}`}>{value}</dd>
    </div>
  );
}

function profitTone(value: string | null) {
  if (value === null) return "text-[var(--px-muted)]";
  return BigInt(value) < 0n ? "text-[var(--px-negative-text)]" : "text-[var(--px-forest)]";
}

import {
  formatInverseInterval,
  formatInverseStatus,
} from "../lib/financial-presentation";

const savedIntervalDescription = formatInverseInterval;
const savedInverseStatus = formatInverseStatus;

function savedInverseLimitation(code: string) {
  if (code === "NO_TARGET_SELECTED") return "ยังไม่ได้เลือกเป้ากำไร จึงไม่มีช่วงราคาหรือผลการเงินให้บันทึก";
  if (code === "POSITIVE_GROSS_PROFIT_TARGET_WITH_ZERO_QUANTITY") return "จำนวนขายเป็นศูนย์ ทำให้กำไรขั้นต้นเป็นศูนย์ไม่ว่าราคาต่อชิ้นจะเป็นเท่าใด";
  if (code === "UNIT_COST_UNKNOWN_FOR_INVERSE_PRICING") return "ยังไม่ทราบต้นทุนต่อชิ้น จึงคำนวณราคาที่ทำให้ถึงเป้ากำไรไม่ได้";
  if (code === "MINIMUM_REQUIRED_PRICE_EXCEEDS_BUSINESS_MAXIMUM") return "ราคาที่ต้องใช้สูงกว่าราคาสูงสุดของธุรกิจที่ระบุ";
  if (code === "MINIMUM_REQUIRED_PRICE_OUTSIDE_SUPPORTED_DOMAIN") return "ราคาที่ต้องใช้สูงกว่าขีดจำกัดราคาที่ระบบรองรับ";
  if (code === "BUSINESS_PRICE_BOUNDS_OUTSIDE_SUPPORTED_DOMAIN") return "ขอบเขตราคาของธุรกิจอยู่นอกช่วงราคาที่ระบบรองรับ";
  if (code === "TARGET_EXCEEDS_MAXIMUM_POSSIBLE_GROSS_PROFIT") return "เป้ากำไรสูงกว่ากำไรสูงสุดภายในเพดานราคาที่ระบุ";
  return code;
}

export function ReportDetail({ reportId, embedded = false }: { reportId?: string; embedded?: boolean } = {}) {
  const params = useParams<{ id: string }>();
  const id = reportId ?? params.id;
  const router = useRouter();
  const { transferInput, draftDirty, pendingSave } = useDraftTransfer();
  const [record, setRecord] = useState<ExperimentRecord | null>(null);
  const [status, setStatus] = useState<"LOADING" | "READY" | "ERROR">("LOADING");
  const [error, setError] = useState<string | null>(null);
  const [retryRevision, setRetryRevision] = useState(0);
  const [replaceRequested, setReplaceRequested] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const reuseButtonRef = useRef<HTMLButtonElement>(null);
  const saveInFlight = pendingSave?.status === "SAVING";

  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetch(`/api/v1/experiments/${encodeURIComponent(id)}`, { cache: "no-store", signal: controller.signal });
        if (response.status === 404) throw new Error("ไม่พบรายงานนี้ หรือรายงานถูกลบแล้ว");
        if (!response.ok) throw new Error(`เปิดรายงานไม่สำเร็จ (HTTP ${response.status})`);
        const parsed = ExperimentRecordSchema.safeParse(await response.json());
        if (!parsed.success || parsed.data.id !== id || parsed.data.inputSnapshot.analysisType !== parsed.data.resultSnapshot.analysisType) throw new Error("ข้อมูลรายงานไม่ตรงกับรูปแบบที่รองรับ");
        if (!controller.signal.aborted) {
          setRecord(parsed.data);
          setStatus("READY");
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setStatus("ERROR");
          setError(cause instanceof Error ? cause.message : "เชื่อมต่อรายงานไม่ได้");
        }
      }
    })();
    return () => controller.abort();
  }, [id, retryRevision]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (replaceRequested && !dialog.open) dialog.showModal();
    if (!replaceRequested && dialog.open) dialog.close();
  }, [replaceRequested]);

  if (status === "LOADING") {
    const loadingContent = <div className={embedded ? "py-4" : "mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8"}><p role="status" className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] px-4 py-5 text-sm text-[var(--px-muted)]">กำลังเปิดรายงาน…</p></div>;
    return embedded ? loadingContent : <main className="min-h-[calc(100vh-6.5rem)] bg-[var(--px-canvas)] text-[var(--px-ink)] md:min-h-[calc(100vh-3.5rem)]">{loadingContent}</main>;
  }
  if (status === "ERROR" || !record) {
    const errorContent = (
      <div className={embedded ? "py-2" : "mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8"}>
        {!embedded && <Link href="/reports" className="inline-flex min-h-11 items-center font-medium text-[var(--px-forest)] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--px-focus)]">กลับไปหน้ารายงาน</Link>}
        <section className={`${embedded ? "" : "mt-4 "}max-w-3xl rounded-xl border border-[var(--px-border)] bg-[var(--px-surface)] p-5 sm:p-6`}>
          <p className="text-sm font-semibold text-[var(--px-negative-text)]">รายงานไม่พร้อมใช้งาน</p>
          <h2 className="mt-1 text-xl font-semibold">เปิดรายงานไม่ได้</h2>
          <p role="alert" className="mt-3 break-words border-l-2 border-[var(--px-negative)] pl-3 text-sm leading-6">{error}</p>
          <DsButton type="button" variant="secondary" onClick={() => { setError(null); setStatus("LOADING"); setRetryRevision((revision) => revision + 1); }} className="mt-4 min-h-11 rounded-lg px-4">ลองโหลดอีกครั้ง</DsButton>
        </section>
      </div>
    );
    return embedded ? errorContent : <main className="min-h-[calc(100vh-6.5rem)] bg-[var(--px-canvas)] text-[var(--px-ink)] md:min-h-[calc(100vh-3.5rem)]">{errorContent}</main>;
  }

  const input = record.inputSnapshot;
  const result = record.resultSnapshot;
  const analysisTitle = {
    ANALYSIS: "ผลวิเคราะห์การเงิน",
    COMPARISON: "ผลเปรียบเทียบทางเลือก",
    FEASIBILITY: "ผลประเมินเป้าหมาย",
    INVERSE_PRICING: "ผลคำนวณราคาตามเป้ากำไร",
    SENSITIVITY: "ผลวิเคราะห์ความอ่อนไหว",
  }[result.analysisType];

  function reuse() {
    if (saveInFlight) return;
    if (draftDirty) {
      setReplaceRequested(true);
      return;
    }
    replaceDraft();
  }

  function replaceDraft() {
    if (saveInFlight) return;
    setReplaceRequested(false);
    transferInput(input);
    router.push("/decision-lab");
  }

  function closeReplaceDialog() {
    setReplaceRequested(false);
    requestAnimationFrame(() => reuseButtonRef.current?.focus());
  }

  const modeAccent = {
    ANALYSIS: { border: "border-t-[var(--px-revenue)]", badge: "border-[var(--px-revenue)]/30 bg-[var(--px-revenue)]/15 text-[var(--px-revenue-text)]" },
    COMPARISON: { border: "border-t-[var(--px-citron)]", badge: "border-[var(--px-citron)]/30 bg-[var(--px-citron)]/15 text-[var(--px-citron)]" },
    FEASIBILITY: { border: "border-t-[var(--px-profit)]", badge: "border-[var(--px-profit)]/30 bg-[var(--px-profit-soft)] text-[var(--px-profit-text)]" },
    INVERSE_PRICING: { border: "border-t-[var(--px-inventory)]", badge: "border-[var(--px-inventory)]/30 bg-[var(--px-inventory)]/15 text-[var(--px-inventory-text)]" },
    SENSITIVITY: { border: "border-t-[var(--px-cost)]", badge: "border-[var(--px-cost)]/30 bg-[var(--px-cost)]/15 text-[var(--px-cost-text)]" },
  }[result.analysisType];

  const detailBody = (
      <div className={embedded ? "min-w-0" : "mx-auto w-full max-w-6xl min-w-0 px-3 py-3 sm:px-5 lg:px-6"}>
        <div className="mb-2.5 flex min-w-0 flex-wrap items-center justify-between gap-2">
          {embedded ? (
            <Link href={`/reports/${id}`} className="inline-flex min-h-8 items-center text-xs font-medium text-[var(--px-forest)] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--px-focus)]">เปิดหน้าเต็ม →</Link>
          ) : (
            <Link href="/reports" className="inline-flex min-h-8 items-center text-xs font-medium text-[var(--px-forest)] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--px-focus)]">← กลับไปหน้ารายงาน</Link>
          )}
          <DsButton ref={reuseButtonRef} type="button" variant="primary" size="sm" disabled={saveInFlight} onClick={reuse} className="min-h-8 rounded-md px-3 py-1 text-xs">ใช้ข้อมูลนี้เป็นร่างใหม่</DsButton>
          {saveInFlight && <p role="status" className="text-xs text-[var(--px-muted)]">กำลังบันทึกรายงาน จึงยังใช้ข้อมูลรายงานอื่นเป็นร่างใหม่ไม่ได้</p>}
        </div>

        <header className={`min-w-0 rounded-lg border border-[var(--px-border)] border-t-2 ${modeAccent.border} bg-[var(--px-surface)] p-3 sm:p-3.5`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            {embedded ? (
              <h2 data-testid="embedded-report-title" className="break-words text-base font-semibold leading-snug tracking-tight sm:text-lg">{record.title || "รายงานไม่มีชื่อ"}</h2>
            ) : (
              <h1 className="break-words text-lg font-semibold leading-snug tracking-tight sm:text-xl">{record.title || "รายงานไม่มีชื่อ"}</h1>
            )}
            <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${modeAccent.badge}`}>{analysisTitle}</span>
          </div>
          <p className="mt-1 break-words text-xs text-[var(--px-muted)]">บันทึกเมื่อ {timestamp.format(new Date(record.createdAt))} · v{record.modelVersion} (รูปแบบ {record.schemaVersion}) · ภาพบันทึกเดิม ไม่มีการคำนวณย้อนหลัง</p>
        </header>

        <div className={`mt-2.5 grid min-w-0 items-start gap-3 ${embedded ? "grid-cols-1" : "xl:grid-cols-[minmax(0,1fr)_18rem]"}`}>
          <section className="min-w-0 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-3 sm:p-3.5" aria-labelledby="saved-result-title">
            <h2 id="saved-result-title" className="border-b border-[var(--px-border)] pb-1.5 text-sm font-semibold">ผลที่บันทึกไว้</h2>

            {result.analysisType === "ANALYSIS" && input.analysisType === "ANALYSIS" && <>
              <dl className="mt-2.5 grid min-w-0 grid-cols-2 gap-2 xl:grid-cols-4">
                <LeadMetric label="กำไรขั้นต้น" value={result.result.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.result.grossProfitSatang)} valueClassName={profitTone(result.result.grossProfitSatang)} />
                <LeadMetric label="อัตรากำไรขั้นต้น" value={result.result.grossMargin ? formatRatioPercent(result.result.grossMargin) : "คำนวณไม่ได้"} />
                <LeadMetric label="รายได้" value={formatSatangToThb(result.result.revenueSatang)} valueClassName="text-[var(--px-revenue-text)]" />
                <LeadMetric label="ต้นทุนขาย" value={result.result.cogsSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.result.cogsSatang)} valueClassName="text-[var(--px-cost-text)]" />
              </dl>
              <div className="mt-2.5 grid items-start gap-2.5 lg:grid-cols-2">
                <FinancialCompositionBar result={result.result} testId="report-analysis-composition" />
                {input.availableStock?.compatible && input.availableStock.units > 0 && result.result.remainingStock !== null ? (
                  <InventoryBalanceBar
                    salesQuantity={input.salesQuantity}
                    availableUnits={input.availableStock.units}
                    remainingStock={result.result.remainingStock}
                    testId="report-inventory-balance"
                  />
                ) : null}
              </div>
              <dl className="mt-2.5 grid min-w-0 gap-x-6 sm:grid-cols-3">
                <Metric label="จำนวนขาย" value={`${input.salesQuantity.toLocaleString("th-TH")} ชิ้น`} />
                <Metric label="สินค้าคงเหลือหลังขาย" value={result.result.remainingStock === null ? "ไม่ระบุ" : `${result.result.remainingStock.toLocaleString("th-TH")} ชิ้น`} />
                <Metric label="ความครบถ้วนของผล" value={result.result.completeness === "COMPLETE" ? "ครบถ้วน" : "บางส่วน"} />
                {result.result.unavailable.map((item) => <Metric key={item.metric} label={item.metric} value={item.reason} />)}
              </dl>
            </>}

            {result.analysisType === "COMPARISON" && <>
              <dl className="mt-4 grid min-w-0 gap-3 xl:grid-cols-3">
                <LeadMetric label="กำไรขั้นต้นฐาน" value={result.baseline.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.baseline.grossProfitSatang)} valueClassName={profitTone(result.baseline.grossProfitSatang)} />
                <LeadMetric label="กำไรขั้นต้นทางเลือก" value={result.scenario.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.scenario.grossProfitSatang)} valueClassName={profitTone(result.scenario.grossProfitSatang)} />
                <LeadMetric label="ผลต่างกำไรขั้นต้น" value={result.delta.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.delta.grossProfitSatang)} valueClassName={profitTone(result.delta.grossProfitSatang)} />
              </dl>
              <div className="mt-4">
                <ComparisonVarianceChart result={result} testId="report-comparison-chart" />
              </div>
              <p className="mt-4 flex items-center gap-2 rounded-md bg-[var(--px-surface-raised)] px-3 py-2 text-xs leading-5 text-[var(--px-muted)] xl:hidden"><span aria-hidden="true" className="text-base font-semibold text-[var(--px-forest)]">↔</span>เลื่อนตารางในแนวนอนเพื่อดูทุกคอลัมน์</p>
              <div className="mt-2 overflow-x-auto rounded-lg border border-[var(--px-border)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--px-focus)]" role="region" aria-label="ตารางผลการเงิน เลื่อนในแนวนอนได้" tabIndex={0} onKeyDown={(event) => {
                if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                  event.currentTarget.scrollLeft += event.key === "ArrowLeft" ? -48 : 48;
                  event.preventDefault();
                }
              }}>
                <table className="w-full min-w-[520px] text-left text-sm">
                  <caption className="sr-only">ผลรายได้ กำไรขั้นต้น และอัตรากำไรขั้นต้นของฐานกับทางเลือกจากรายงานนี้</caption>
                  <thead className="bg-[var(--px-canvas)] text-xs text-[var(--px-muted)]"><tr><th scope="col" className="px-3 py-3 font-semibold">ตัวชี้วัด</th><th scope="col" className="px-3 py-3 font-semibold">ฐานเปรียบเทียบ</th><th scope="col" className="px-3 py-3 font-semibold">ทางเลือก</th><th scope="col" className="px-3 py-3 font-semibold">ผลต่าง (ทางเลือก − ฐาน)</th></tr></thead>
                  <tbody className="divide-y divide-[var(--px-border)] text-[var(--px-ink)]">
                    <tr><th scope="row" className="px-3 py-3 font-medium">รายได้</th><td className="px-3 py-3 tabular-nums">{formatSatangToThb(result.baseline.revenueSatang)}</td><td className="px-3 py-3 tabular-nums">{formatSatangToThb(result.scenario.revenueSatang)}</td><td className="px-3 py-3 tabular-nums">{formatSatangToThb(result.delta.revenueSatang)}</td></tr>
                    <tr><th scope="row" className="px-3 py-3 font-medium">กำไรขั้นต้น</th><td className="px-3 py-3 tabular-nums">{result.baseline.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.baseline.grossProfitSatang)}</td><td className="px-3 py-3 tabular-nums">{result.scenario.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.scenario.grossProfitSatang)}</td><td className="px-3 py-3 tabular-nums">{result.delta.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.delta.grossProfitSatang)}</td></tr>
                    <tr><th scope="row" className="px-3 py-3 font-medium">อัตรากำไรขั้นต้น</th><td className="px-3 py-3 tabular-nums">{result.baseline.grossMargin ? formatRatioPercent(result.baseline.grossMargin) : "คำนวณไม่ได้"}</td><td className="px-3 py-3 tabular-nums">{result.scenario.grossMargin ? formatRatioPercent(result.scenario.grossMargin) : "คำนวณไม่ได้"}</td><td className="px-3 py-3 tabular-nums">{result.delta.grossMarginPercentagePoints ? <><span className="block font-semibold">{formatPercentagePoints(result.delta.grossMarginPercentagePoints)}</span><span className="mt-1 block text-xs text-[var(--px-muted)]">ค่าอัตราส่วนที่บันทึก: {formatExactPercentagePoints(result.delta.grossMarginPercentagePoints)}</span></> : "คำนวณไม่ได้"}</td></tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs leading-5 text-[var(--px-muted)]">ค่าร้อยละจุดปัดเศษสองตำแหน่งแสดงเพื่ออ่านง่าย พร้อมเศษส่วนที่บันทึกไว้และหน่วย pp</p>
              <dl className="mt-3 grid min-w-0 gap-x-8 sm:grid-cols-2">
                <Metric label="ต้นทุนขายฐาน" value={result.baseline.cogsSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.baseline.cogsSatang)} />
                <Metric label="ต้นทุนขายทางเลือก" value={result.scenario.cogsSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.scenario.cogsSatang)} />
                <Metric label="ผลต่างต้นทุนขาย" value={result.delta.cogsSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.delta.cogsSatang)} />
                {result.delta.cogsRelative && <Metric label="ผลต่างต้นทุนขาย (%)" value={formatRatioPercent(result.delta.cogsRelative)} />}
                {result.delta.revenueRelative && <Metric label="ผลต่างรายได้ (%)" value={formatRatioPercent(result.delta.revenueRelative)} />}
                {result.delta.grossProfitRelative && <Metric label="ผลต่างกำไรขั้นต้น (%)" value={formatRatioPercent(result.delta.grossProfitRelative)} />}
                <Metric label="สต็อกคงเหลือฐาน" value={result.baseline.remainingStock === null ? "ไม่ทราบ" : `${result.baseline.remainingStock.toLocaleString("th-TH")} ชิ้น`} />
                <Metric label="สต็อกคงเหลือทางเลือก" value={result.scenario.remainingStock === null ? "ไม่ทราบ" : `${result.scenario.remainingStock.toLocaleString("th-TH")} ชิ้น`} />
                <Metric label="ผลต่างสต็อกคงเหลือ" value={result.delta.remainingStock === null ? "ไม่ทราบ" : `${result.delta.remainingStock.toLocaleString("th-TH")} ชิ้น`} />
              </dl>
              {BigInt(result.delta.revenueSatang) > 0n && result.delta.grossProfitSatang !== null && BigInt(result.delta.grossProfitSatang) < 0n && <p className="mt-4 rounded-lg border-l-4 border-[var(--px-citron)] bg-[var(--px-surface-raised)] p-4 text-sm leading-6">รายได้เพิ่มขึ้นแต่กำไรขั้นต้นลดลง เพราะต้นทุนขายเพิ่มขึ้นมากกว่ารายได้ที่เพิ่ม</p>}
            </>}

            {result.analysisType === "FEASIBILITY" && input.analysisType === "FEASIBILITY" && <>
              <dl className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">
                <LeadMetric label="สถานะเป้าหมาย" value={formatFeasibilityStatus(result)} />
                <LeadMetric label="ช่วงจำนวนที่เป็นไปได้" value={formatFeasibilityBounds(result)} />
              </dl>
              <div className="mt-4">
                <QuantityBoundsVisualizer result={result} testId="report-feasibility-chart" />
              </div>
              <dl className="mt-4 grid min-w-0 gap-x-8 sm:grid-cols-2">
                <Metric label="ความครบถ้วนของผล" value={result.completeness === "COMPLETE" ? "ครบถ้วน" : "บางส่วน"} />
                <Metric label="ราคา/ชิ้น" value={formatSatangToThb(input.unitPriceSatang)} />
                <Metric label="ต้นทุน/ชิ้น" value={input.unitCostSatang === null ? "ไม่ทราบ" : formatSatangToThb(input.unitCostSatang)} />
                {result.maxGrossProfitSatang != null && <Metric label="กำไรขั้นต้นสูงสุด" value={formatSatangToThb(result.maxGrossProfitSatang)} />}
                {result.shortfallGrossProfitSatang != null && <Metric label="กำไรที่ขาดจากเป้า" value={formatSatangToThb(result.shortfallGrossProfitSatang)} />}
                {result.bounds.kind === "EMPTY" && <Metric label="เหตุผล" value={formatFeasibilityNote(result.bounds.reason)} />}
                {result.limitations.map((limitation) => <Metric key={limitation} label="ข้อจำกัด" value={formatFeasibilityNote(limitation)} />)}
              </dl>
            </>}

            {result.analysisType === "INVERSE_PRICING" && input.analysisType === "INVERSE_PRICING" && <>
              <dl className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">
                <LeadMetric label="สถานะตามเงื่อนไข" value={savedInverseStatus(result)} valueClassName={result.status === "INFEASIBLE" ? "text-[var(--px-negative-text)]" : result.status === "PARTIAL" ? "text-[var(--px-unknown-text)]" : "text-[var(--px-forest)]"} />
                <LeadMetric label="ราคาขั้นต่ำที่ระบบรองรับ" value={input.salesQuantity === 0 && result.status === "FEASIBLE" && result.supportedPriceInterval.kind === "FINITE" ? "ไม่ต้องเลือกราคาเมื่อจำนวนขายเป็นศูนย์" : result.recommendedUnitPriceSatang === null ? "ไม่มีราคาที่ระบบแสดงได้" : formatSatangToThb(result.recommendedUnitPriceSatang)} />
              </dl>
              <div className="mt-4">
                <PriceIntervalVisualizer result={result} testId="report-inverse-chart" />
              </div>
              <dl className="mt-4 grid min-w-0 gap-x-8 sm:grid-cols-2">
                <Metric label="เป้ากำไรขั้นต้นขั้นต่ำ" value={input.minimumGrossProfitSatang === null ? "ไม่ได้กำหนด" : formatSatangToThb(input.minimumGrossProfitSatang)} />
                <Metric label="ราคาขั้นต่ำจากเป้ากำไร ก่อนใช้กรอบธุรกิจ" value={result.minimumRequiredUnitPriceSatang === null ? "ยังระบุไม่ได้" : formatSatangToThb(result.minimumRequiredUnitPriceSatang)} />
                <Metric label="ช่วงราคาตามกรอบธุรกิจ" value={savedIntervalDescription(result.businessPriceInterval)} />
                <Metric label="ช่วงราคาที่ระบบรองรับ" value={savedIntervalDescription(result.supportedPriceInterval)} />
                <Metric label="กำไรขั้นต้นสูงกว่าเป้า" value={result.grossProfitSurplusSatang === null ? "ยังระบุไม่ได้" : formatSatangToThb(result.grossProfitSurplusSatang)} />
                <Metric label="กำไรขั้นต้นที่ยังขาดจากเป้า" value={result.grossProfitShortfallSatang === null ? "ยังระบุไม่ได้" : formatSatangToThb(result.grossProfitShortfallSatang)} />
                {result.result && <>
                  <Metric label="ราคาที่ใช้คำนวณ" value={result.result.unitPriceSatang === null ? "ไม่มีราคาที่ต้องระบุเมื่อจำนวนขายเป็นศูนย์" : formatSatangToThb(result.result.unitPriceSatang)} />
                  <Metric label="รายรับ" value={formatSatangToThb(result.result.revenueSatang)} />
                  <Metric label="ต้นทุนขาย" value={result.result.cogsSatang === null ? "ยังระบุไม่ได้" : formatSatangToThb(result.result.cogsSatang)} />
                  <Metric label="กำไรขั้นต้น" value={result.result.grossProfitSatang === null ? "ยังระบุไม่ได้" : formatSatangToThb(result.result.grossProfitSatang)} valueClassName={profitTone(result.result.grossProfitSatang)} />
                  <Metric label="อัตรากำไรขั้นต้น" value={result.result.grossMargin === null ? "คำนวณไม่ได้ เพราะรายรับเป็นศูนย์" : formatRatioPercent(result.result.grossMargin)} />
                  <Metric label="ความครบถ้วนของผล" value={result.result.completeness === "COMPLETE" ? "ครบถ้วน" : "บางส่วน"} />
                </>}
                {result.limitations.map((limitation) => <Metric key={limitation} label="ข้อจำกัด" value={savedInverseLimitation(limitation)} />)}
              </dl>
              <p className="mt-4 rounded-lg border-l-2 border-[var(--px-citron)] bg-[var(--px-surface-raised)] p-4 text-sm leading-6">จำนวนขายในภาพบันทึกเป็นสมมติฐานคงที่ ผลนี้ไม่จำลองการตอบสนองของลูกค้าต่อราคา และไม่ใช่การพยากรณ์หรือข้อสรุปเชิงสาเหตุ</p>
            </>}

            {result.analysisType === "SENSITIVITY" && input.analysisType === "SENSITIVITY" && <>
              <dl className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">
                <LeadMetric label="กำไรขั้นต้นฐาน" value={formatSatangToThb(result.baseline.grossProfitSatang ?? "0")} />
                <LeadMetric label="เป้ากำไรขั้นต้น" value={result.minimumGrossProfitSatang === null ? "ไม่ได้กำหนด" : formatSatangToThb(result.minimumGrossProfitSatang)} />
              </dl>
              <div className="mt-4">
                <SensitivityNumericChart result={result} testId="report-sensitivity-chart" />
              </div>
              <div className="mt-4 overflow-x-auto" tabIndex={0}>
                <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--px-border)] text-[var(--px-muted)]">
                      <th className="py-2 pr-3">ค่าแกน ({result.axis})</th>
                      <th className="py-2 pr-3">กำไรขั้นต้น</th>
                      <th className="py-2 pr-3">Δ กำไรเทียบฐาน</th>
                      <th className="py-2 pr-3">ส่วนต่างเทียบเป้า</th>
                      <th className="py-2">สถานะเป้า</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.points.map((pt, idx) => (
                      <tr key={idx} className={`border-b border-[var(--px-border)] ${pt.isBaseline ? "bg-[var(--px-surface-raised)] font-semibold" : ""}`}>
                        <td className="py-2 pr-3 tabular-nums">
                          {result.axis === "SALES_QUANTITY" ? `${Number(pt.axisValue).toLocaleString("th-TH")} ชิ้น` : formatSatangToThb(String(pt.axisValue))}
                          {pt.isBaseline ? " (ฐาน)" : ""}
                        </td>
                        <td className="py-2 pr-3 tabular-nums">{formatSatangToThb(pt.result.grossProfitSatang ?? "0")}</td>
                        <td className="py-2 pr-3 tabular-nums">{formatSatangToThb(pt.deltaGrossProfitSatang)}</td>
                        <td className="py-2 pr-3 tabular-nums">{pt.targetHeadroomSatang === null ? "—" : formatSatangToThb(pt.targetHeadroomSatang)}</td>
                        <td className="py-2">{pt.targetStatus === "MET" ? "ถึงเป้า" : pt.targetStatus === "NOT_MET" ? "ต่ำกว่าเป้า" : "ไม่ระบุเป้า"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 rounded-lg border-l-2 border-[var(--px-citron)] bg-[var(--px-surface-raised)] p-4 text-sm leading-6">
                การวิเคราะห์ความอ่อนไหวปรับเปลี่ยนทีละ 1 ตัวแปรโดยคงสมมติฐานอื่นไว้คงที่ ไม่จำลองความยืดหยุ่นของอุปสงค์และไม่ใช่การพยากรณ์
              </p>
            </>}
        </section>

        <aside className={`min-w-0 ${embedded ? "grid items-start gap-2.5 md:grid-cols-2" : "grid items-start gap-2.5 md:grid-cols-2 xl:grid-cols-1"}`} aria-label="ข้อมูลและสมมติฐานของรายงาน">
          <section className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-3">
            <h2 className="border-b border-[var(--px-border)] pb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--px-muted)]">ข้อมูลตั้งต้น</h2>
            <dl className={`mt-2 grid gap-x-4 gap-y-0.5 text-xs ${embedded ? "grid-cols-2" : "grid-cols-2 xl:grid-cols-1"}`}>
              {input.analysisType === "ANALYSIS" && <>
                <Metric label="ราคาขายต่อชิ้น" value={formatSatangToThb(input.unitPriceSatang)} />
                <Metric label="ต้นทุนต่อชิ้น" value={input.unitCostSatang === null ? "ไม่ทราบ" : formatSatangToThb(input.unitCostSatang)} />
                <Metric label="จำนวนขาย" value={`${input.salesQuantity.toLocaleString("th-TH")} ชิ้น`} />
                <Metric label="สต็อกที่ระบุ" value={stockDescription(input.availableStock)} />
              </>}
              {input.analysisType === "COMPARISON" && <>
                <Metric label="ราคาฐานต่อชิ้น" value={formatSatangToThb(input.baseline.unitPriceSatang)} />
                <Metric label="ต้นทุนฐานต่อชิ้น" value={input.baseline.unitCostSatang === null ? "ไม่ทราบ" : formatSatangToThb(input.baseline.unitCostSatang)} />
                <Metric label="จำนวนขายฐาน" value={`${input.baseline.salesQuantity.toLocaleString("th-TH")} ชิ้น`} />
                <Metric label="สต็อกฐาน" value={stockDescription(input.baseline.availableStock)} />
                <Metric label="เจตนาราคาทางเลือก" value={comparisonPriceIntent(input)} />
                <Metric label="ต้นทุนทางเลือกต่อชิ้น" value={input.scenario.unitCostSatang === null ? "ไม่ทราบ" : formatSatangToThb(input.scenario.unitCostSatang)} />
                <Metric label="จำนวนขายทางเลือก" value={`${input.scenario.salesQuantity.toLocaleString("th-TH")} ชิ้น`} />
                <Metric label="สต็อกทางเลือก" value={stockDescription(input.scenario.availableStock)} />
              </>}
              {input.analysisType === "FEASIBILITY" && <>
                <Metric label="ราคาขายต่อชิ้น" value={formatSatangToThb(input.unitPriceSatang)} />
                <Metric label="ต้นทุนต่อชิ้น" value={input.unitCostSatang === null ? "ไม่ทราบ" : formatSatangToThb(input.unitCostSatang)} />
                <Metric label="เงื่อนไขสต็อก" value={input.stockConstraint === "NOT_APPLICABLE" ? "ไม่ใช้สต็อกเป็นเงื่อนไข" : input.stockConstraint === "UNKNOWN" || (input.stockConstraint === undefined && input.availableStock === null) ? "ไม่ทราบสต็อก" : "ใช้สต็อกเป็นเงื่อนไข"} />
                <Metric label="สต็อกที่ระบุ" value={input.availableStock === null ? "ไม่ระบุ" : `${input.availableStock.toLocaleString("th-TH")} ชิ้น`} />
                <Metric label="เป้ารายได้ขั้นต่ำ" value={input.minimumRevenueSatang === null ? "ไม่ได้กำหนด" : formatSatangToThb(input.minimumRevenueSatang)} />
                <Metric label="เป้ากำไรขั้นต้นขั้นต่ำ" value={input.minimumGrossProfitSatang === null ? "ไม่ได้กำหนด" : formatSatangToThb(input.minimumGrossProfitSatang)} />
              </>}
              {input.analysisType === "INVERSE_PRICING" && <>
                <Metric label="ต้นทุนต่อชิ้น" value={input.unitCostSatang === null ? "ไม่ทราบ" : formatSatangToThb(input.unitCostSatang)} />
                <Metric label="จำนวนขายคงที่" value={`${input.salesQuantity.toLocaleString("th-TH")} ชิ้น`} />
                <Metric label="เป้ากำไรขั้นต้นขั้นต่ำ" value={input.minimumGrossProfitSatang === null ? "ไม่ได้กำหนด" : formatSatangToThb(input.minimumGrossProfitSatang)} />
                <Metric label="ราคาขั้นต่ำของธุรกิจ" value={input.minimumUnitPriceSatang == null ? "ไม่ได้กำหนด" : formatSatangToThb(input.minimumUnitPriceSatang)} />
                <Metric label="ราคาสูงสุดของธุรกิจ" value={input.maximumUnitPriceSatang == null ? "ไม่ได้กำหนด" : formatSatangToThb(input.maximumUnitPriceSatang)} />
              </>}
              {input.analysisType === "SENSITIVITY" && <>
                <Metric label="ราคาขายฐาน" value={formatSatangToThb(input.baseline.unitPriceSatang)} />
                <Metric label="ต้นทุนฐาน" value={formatSatangToThb(input.baseline.unitCostSatang)} />
                <Metric label="จำนวนขายฐาน" value={`${input.baseline.salesQuantity.toLocaleString("th-TH")} ชิ้น`} />
                <Metric label="สต็อกฐาน" value={stockDescription(input.baseline.availableStock)} />
                <Metric label="แกนที่ทดสอบ" value={input.sweep.axis} />
                <Metric label="จำนวนจุดทดสอบ" value={`${input.sweep.axis === "SALES_QUANTITY" ? input.sweep.values.length : input.sweep.valuesSatang.length} จุด`} />
                <Metric label="เป้ากำไรขั้นต้นขั้นต่ำ" value={input.minimumGrossProfitSatang === null ? "ไม่ได้กำหนด" : formatSatangToThb(input.minimumGrossProfitSatang)} />
              </>}
            </dl>
          </section>

          <section className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-3">
            <h2 className="border-b border-[var(--px-border)] pb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--px-muted)]">บริบท สมมติฐาน และข้อจำกัด</h2>
            <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
              <div><dt className="text-[11px] text-[var(--px-muted)]">ช่วงเวลา</dt><dd className="mt-0.5 font-medium">{input.context.horizonDays} วัน</dd></div>
              <div><dt className="text-[11px] text-[var(--px-muted)]">แหล่งข้อมูล</dt><dd className="mt-0.5 font-medium">{input.context.source === "DEMO" ? "ข้อมูลสาธิตสังเคราะห์" : "ข้อมูลที่ผู้ใช้กรอก"}</dd></div>
              <div><dt className="text-[11px] text-[var(--px-muted)]">หลักฐานจำนวนขาย</dt><dd className="mt-0.5 font-medium">{input.context.quantityEvidence === "ASSUMPTION" ? "สมมติฐานสำหรับการจำลอง" : "ข้อมูลย้อนหลังที่รายงาน"}</dd></div>
              <div><dt className="text-[11px] text-[var(--px-muted)]">สินค้า</dt><dd className="mt-0.5 break-words font-medium">{input.context.productLabel || "ไม่ได้ระบุ"}</dd></div>
            </dl>
            <p className="mt-2.5 border-t border-[var(--px-border)] pt-2 text-[11px] leading-4 text-[var(--px-muted)]">
              ข้อจำกัด: กำไรขั้นต้นไม่รวมค่าใช้จ่ายดำเนินงาน ภาษี หรือกระแสเงินสด จำนวนขายเป็นข้อมูลที่ระบุ ไม่ใช่การพยากรณ์อุปสงค์
            </p>
          </section>
        </aside>
      </div>

      <dialog ref={dialogRef} onCancel={(event) => { event.preventDefault(); closeReplaceDialog(); }} className="fixed inset-0 m-auto w-[min(92vw,28rem)] rounded-xl border border-[var(--px-border)] bg-[var(--px-surface)] p-0 text-[var(--px-ink)] shadow-2xl backdrop:bg-[var(--px-backdrop)]" aria-labelledby="replace-draft-title">
        <div className="p-5 sm:p-6">
          <p className="text-sm font-semibold text-[var(--px-forest)]">ใช้ข้อมูลจากภาพบันทึกเดิม</p>
          <h2 id="replace-draft-title" className="mt-1 text-lg font-semibold">แทนที่แบบร่างปัจจุบันหรือไม่</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--px-muted)]">การใช้ข้อมูลจากรายงานนี้จะแทนที่แบบร่างที่กำลังแก้ไขอยู่ และจะต้องคำนวณผลใหม่</p>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <DsButton type="button" variant="secondary" autoFocus onClick={closeReplaceDialog} className="min-h-11 rounded-lg px-4">ยกเลิก</DsButton>
            <DsButton type="button" variant="primary" onClick={replaceDraft} className="min-h-11 rounded-lg px-4">แทนที่แบบร่าง</DsButton>
          </div>
        </div>
      </dialog>
      </div>
  );

  return embedded ? detailBody : (
    <main className="min-h-[calc(100vh-6.5rem)] bg-[var(--px-canvas)] text-[var(--px-ink)] md:min-h-[calc(100vh-3.5rem)]">
      {detailBody}
    </main>
  );
}
