"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ExperimentRecordSchema, type EvaluationInput, type ExperimentRecord } from "@pronexia/contracts";
import { useDraftTransfer } from "./DraftTransfer";
import { formatExactPercentagePoints, formatFeasibilityBounds, formatFeasibilityNote, formatFeasibilityStatus, formatPercentagePoints, formatRatioPercent, formatSatangToThb } from "../lib/format";
import { DsButton } from "./ds/primitives";
import { DsSkeleton } from "../ui";
import {
  ComparisonVarianceChart,
  FinancialCompositionBar,
  InventoryBalanceBar,
  PriceIntervalVisualizer,
  QuantityBoundsVisualizer,
  SensitivityNumericChart,
} from "./ds/FinancialCharts";
import { useAppLocale, type AppLocale } from "../lib/app-locale";

const timestampTh = new Intl.DateTimeFormat("th-TH", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Bangkok" });
const timestampEn = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Bangkok" });

function stockDescription(stock: { units: number; compatible: boolean } | null, locale: AppLocale = "th") {
  const isTh = locale === "th";
  if (!stock) return isTh ? "ไม่ระบุ" : "Not specified";
  return isTh
    ? `${stock.units.toLocaleString("th-TH")} ชิ้น · ${stock.compatible ? "สต็อกสอดคล้องกับจำนวนขาย" : "สต็อกไม่สอดคล้องกับจำนวนขาย"}`
    : `${stock.units.toLocaleString("en-US")} units · ${stock.compatible ? "Stock compatible with sales quantity" : "Stock incompatible with sales quantity"}`;
}

function comparisonPriceIntent(
  input: Extract<EvaluationInput, { analysisType: "COMPARISON" }>,
  locale: AppLocale = "th",
) {
  const isTh = locale === "th";
  const pricing = input.scenario.pricing;
  if (pricing.type === "DIRECT") {
    return isTh
      ? `กำหนดราคาเอง · ${formatSatangToThb(pricing.unitPriceSatang)}`
      : `Direct price · ${formatSatangToThb(pricing.unitPriceSatang)}`;
  }
  const percent = (pricing.basisPoints / 100).toFixed(2).replace(/\.?0+$/, "");
  return isTh ? `กำหนดส่วนลด · ${percent}%` : `Discount · ${percent}%`;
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
    <div className="min-w-0 rounded-lg border border-[var(--px-border)] border-t-2 border-t-[var(--px-active-fill)] bg-[var(--px-surface-raised)] p-2.5 sm:p-3">
      <dt className="text-xs text-[var(--px-muted)]">{label}</dt>
      <dd className={`mt-1 whitespace-nowrap text-lg font-semibold tabular-nums sm:text-xl ${valueClassName ?? "text-[var(--px-ink)]"}`}>{value}</dd>
    </div>
  );
}

function profitTone(value: string | null) {
  if (value === null) return "text-[var(--px-muted)]";
  return BigInt(value) < 0n ? "text-[var(--px-negative-text)]" : "text-[var(--px-profit-text)]";
}

import {
  formatInverseInterval,
  formatInverseLimitation,
  formatInverseStatus,
} from "../lib/financial-presentation";

const savedIntervalDescription = formatInverseInterval;
const savedInverseStatus = formatInverseStatus;

export function ReportDetail({ reportId, embedded = false }: { reportId?: string; embedded?: boolean } = {}) {
  const { locale, isTh } = useAppLocale();
  const timestamp = isTh ? timestampTh : timestampEn;
  const numLocale = isTh ? "th-TH" : "en-US";
  const unitLabel = isTh ? "ชิ้น" : "units";
  const unknownLabel = isTh ? "ไม่ทราบ" : "Unknown";
  const notSpecifiedLabel = isTh ? "ไม่ระบุ" : "Not specified";
  const notSetLabel = isTh ? "ไม่ได้กำหนด" : "Not set";
  const notComputableLabel = isTh ? "คำนวณไม่ได้" : "Not computable";
  const notDeterminableLabel = isTh ? "ยังระบุไม่ได้" : "Not determinable";
  const untitledReport = isTh ? "รายงานไม่มีชื่อ" : "Untitled report";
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
        if (response.status === 404) throw new Error(isTh ? "ไม่พบรายงานนี้ หรือรายงานถูกลบแล้ว" : "Report not found or has been deleted");
        if (!response.ok) throw new Error(isTh ? `เปิดรายงานไม่สำเร็จ (HTTP ${response.status})` : `Failed to open report (HTTP ${response.status})`);
        const parsed = ExperimentRecordSchema.safeParse(await response.json());
        if (!parsed.success || parsed.data.id !== id || parsed.data.inputSnapshot.analysisType !== parsed.data.resultSnapshot.analysisType) {
          throw new Error(isTh ? "ข้อมูลรายงานไม่ตรงกับรูปแบบที่รองรับ" : "Report data does not match the supported format");
        }
        if (!controller.signal.aborted) {
          setRecord(parsed.data);
          setStatus("READY");
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setStatus("ERROR");
          setError(cause instanceof Error ? cause.message : (isTh ? "เชื่อมต่อรายงานไม่ได้" : "Unable to connect to report"));
        }
      }
    })();
    return () => controller.abort();
  }, [id, retryRevision, isTh]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (replaceRequested && !dialog.open) dialog.showModal();
    if (!replaceRequested && dialog.open) dialog.close();
  }, [replaceRequested]);

  if (status === "LOADING") {
    const loadingContent = (
      <div className={embedded ? "py-4" : "mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8"}>
        <section
          data-testid="report-detail-loading"
          role="status"
          aria-busy="true"
          aria-label={isTh ? "กำลังเปิดรายงาน" : "Opening report"}
          className="space-y-4 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-4"
        >
          <span className="sr-only">{isTh ? "กำลังเปิดรายงาน…" : "Opening report…"}</span>
          <DsSkeleton className="h-6 w-3/5 motion-reduce:animate-none" />
          <DsSkeleton className="h-4 w-2/5 motion-reduce:animate-none" />
          <div className="grid gap-3 sm:grid-cols-2">
            <DsSkeleton className="h-24 motion-reduce:animate-none" />
            <DsSkeleton className="h-24 motion-reduce:animate-none" />
          </div>
        </section>
      </div>
    );
    return embedded ? loadingContent : <main className="min-h-[calc(100vh-6.5rem)] bg-[var(--px-canvas)] text-[var(--px-ink)] md:min-h-[calc(100vh-3.5rem)]">{loadingContent}</main>;
  }
  if (status === "ERROR" || !record) {
    const errorContent = (
      <div className={embedded ? "py-2" : "mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8"}>
        {!embedded && <Link href="/reports" className="inline-flex min-h-11 items-center font-medium text-[var(--px-brand-text)] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--px-focus)]">{isTh ? "กลับไปหน้ารายงาน" : "Back to Reports"}</Link>}
        <section className={`${embedded ? "" : "mt-4 "}max-w-3xl rounded-xl border border-[var(--px-border)] bg-[var(--px-surface)] p-5 sm:p-6`}>
          <p className="text-sm font-semibold text-[var(--px-negative-text)]">{isTh ? "รายงานไม่พร้อมใช้งาน" : "Report unavailable"}</p>
          <h2 className="mt-1 text-xl font-semibold">{isTh ? "เปิดรายงานไม่ได้" : "Unable to open report"}</h2>
          <p role="alert" className="mt-3 break-words border-l-2 border-[var(--px-negative)] pl-3 text-sm leading-6">{error}</p>
          <DsButton type="button" variant="secondary" onClick={() => { setError(null); setStatus("LOADING"); setRetryRevision((revision) => revision + 1); }} className="mt-4 min-h-11 rounded-lg px-4">{isTh ? "ลองโหลดอีกครั้ง" : "Try loading again"}</DsButton>
        </section>
      </div>
    );
    return embedded ? errorContent : <main className="min-h-[calc(100vh-6.5rem)] bg-[var(--px-canvas)] text-[var(--px-ink)] md:min-h-[calc(100vh-3.5rem)]">{errorContent}</main>;
  }

  const input = record.inputSnapshot;
  const result = record.resultSnapshot;
  const analysisTitle = (isTh
    ? {
        ANALYSIS: "ผลวิเคราะห์การเงิน",
        COMPARISON: "ผลเปรียบเทียบทางเลือก",
        FEASIBILITY: "ผลประเมินเป้าหมาย",
        INVERSE_PRICING: "ผลคำนวณราคาตามเป้ากำไร",
        SENSITIVITY: "ผลวิเคราะห์ความอ่อนไหว",
      }
    : {
        ANALYSIS: "Financial Analysis Result",
        COMPARISON: "Scenario Comparison Result",
        FEASIBILITY: "Target Feasibility Result",
        INVERSE_PRICING: "Target-Profit Pricing Result",
        SENSITIVITY: "Sensitivity Analysis Result",
      })[result.analysisType];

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
    COMPARISON: { border: "border-t-[var(--px-active-fill)]", badge: "border-[var(--px-active-border)] bg-[var(--px-active-surface)] text-[var(--px-active-text)]" },
    FEASIBILITY: { border: "border-t-[var(--px-profit)]", badge: "border-[var(--px-profit)]/30 bg-[var(--px-profit-soft)] text-[var(--px-profit-text)]" },
    INVERSE_PRICING: { border: "border-t-[var(--px-inventory)]", badge: "border-[var(--px-inventory)]/30 bg-[var(--px-inventory)]/15 text-[var(--px-inventory-text)]" },
    SENSITIVITY: { border: "border-t-[var(--px-cost)]", badge: "border-[var(--px-cost)]/30 bg-[var(--px-cost)]/15 text-[var(--px-cost-text)]" },
  }[result.analysisType];

  const detailBody = (
      <div className={embedded ? "min-w-0" : "mx-auto w-full max-w-6xl min-w-0 px-3 py-3 sm:px-5 lg:px-6"}>
        <div className="mb-2.5 flex min-w-0 flex-wrap items-center justify-between gap-2">
          {embedded ? (
            <Link href={`/reports/${id}`} className="inline-flex min-h-8 items-center text-xs font-medium text-[var(--px-brand-text)] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--px-focus)]">{isTh ? "เปิดหน้าเต็ม →" : "Open full page →"}</Link>
          ) : (
            <Link href="/reports" className="inline-flex min-h-8 items-center text-xs font-medium text-[var(--px-brand-text)] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--px-focus)]">{isTh ? "← กลับไปหน้ารายงาน" : "← Back to Reports"}</Link>
          )}
          <DsButton ref={reuseButtonRef} type="button" variant="primary" size="sm" disabled={saveInFlight} onClick={reuse} className="min-h-8 rounded-md px-3 py-1 text-xs">{isTh ? "ใช้ข้อมูลนี้เป็นร่างใหม่" : "Use as new draft"}</DsButton>
          {saveInFlight && <p role="status" className="text-xs text-[var(--px-muted)]">{isTh ? "กำลังบันทึกรายงาน จึงยังใช้ข้อมูลรายงานอื่นเป็นร่างใหม่ไม่ได้" : "A report save is in progress; cannot load another report as a draft yet."}</p>}
        </div>

        <header className={`min-w-0 rounded-lg border border-[var(--px-border)] border-t-2 ${modeAccent.border} bg-[var(--px-surface)] p-3 sm:p-3.5`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            {embedded ? (
              <h2 data-testid="embedded-report-title" className="break-words text-base font-semibold leading-snug tracking-tight sm:text-lg">{record.title || untitledReport}</h2>
            ) : (
              <h1 className="break-words text-lg font-semibold leading-snug tracking-tight sm:text-xl">{record.title || untitledReport}</h1>
            )}
            <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${modeAccent.badge}`}>{analysisTitle}</span>
          </div>
          <p className="mt-1 break-words text-xs text-[var(--px-muted)]">
            {isTh
              ? `บันทึกเมื่อ ${timestamp.format(new Date(record.createdAt))} · v${record.modelVersion} (รูปแบบ ${record.schemaVersion}) · ภาพบันทึกเดิม ไม่มีการคำนวณย้อนหลัง`
              : `Saved ${timestamp.format(new Date(record.createdAt))} · v${record.modelVersion} (schema ${record.schemaVersion}) · Saved snapshot, not recalculated`}
          </p>
        </header>

        <div className={`mt-2.5 grid min-w-0 items-start gap-3 ${embedded ? "grid-cols-1" : "xl:grid-cols-[minmax(0,1fr)_18rem]"}`}>
          <section className="min-w-0 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-3 sm:p-3.5" aria-labelledby="saved-result-title">
            <h2 id="saved-result-title" className="border-b border-[var(--px-border)] pb-1.5 text-sm font-semibold">{isTh ? "ผลที่บันทึกไว้" : "Saved Result"}</h2>

            {result.analysisType === "ANALYSIS" && input.analysisType === "ANALYSIS" && <>
              <dl className="mt-2.5 grid min-w-0 grid-cols-2 gap-2 xl:grid-cols-4">
                <LeadMetric label={isTh ? "กำไรขั้นต้น" : "Gross profit"} value={result.result.grossProfitSatang === null ? unknownLabel : formatSatangToThb(result.result.grossProfitSatang)} valueClassName={profitTone(result.result.grossProfitSatang)} />
                <LeadMetric label={isTh ? "อัตรากำไรขั้นต้น" : "Gross margin"} value={result.result.grossMargin ? formatRatioPercent(result.result.grossMargin) : notComputableLabel} />
                <LeadMetric label={isTh ? "รายได้" : "Revenue"} value={formatSatangToThb(result.result.revenueSatang)} valueClassName="text-[var(--px-revenue-text)]" />
                <LeadMetric label={isTh ? "ต้นทุนขาย" : "COGS"} value={result.result.cogsSatang === null ? unknownLabel : formatSatangToThb(result.result.cogsSatang)} valueClassName="text-[var(--px-cost-text)]" />
              </dl>
              <div className="mt-2.5 grid min-w-0 grid-cols-1 items-start gap-2.5 lg:grid-cols-2">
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
                <Metric label={isTh ? "จำนวนขาย" : "Sales quantity"} value={`${input.salesQuantity.toLocaleString(numLocale)} ${unitLabel}`} />
                <Metric label={isTh ? "สินค้าคงเหลือหลังขาย" : "Remaining stock"} value={result.result.remainingStock === null ? notSpecifiedLabel : `${result.result.remainingStock.toLocaleString(numLocale)} ${unitLabel}`} />
                <Metric label={isTh ? "ความครบถ้วนของผล" : "Result completeness"} value={result.result.completeness === "COMPLETE" ? (isTh ? "ครบถ้วน" : "Complete") : (isTh ? "บางส่วน" : "Partial")} />
                {result.result.unavailable.map((item) => <Metric key={item.metric} label={item.metric} value={item.reason} />)}
              </dl>
            </>}

            {result.analysisType === "COMPARISON" && <>
              <dl className="mt-4 grid min-w-0 gap-3 xl:grid-cols-3">
                <LeadMetric label={isTh ? "กำไรขั้นต้นฐาน" : "Baseline gross profit"} value={result.baseline.grossProfitSatang === null ? unknownLabel : formatSatangToThb(result.baseline.grossProfitSatang)} valueClassName={profitTone(result.baseline.grossProfitSatang)} />
                <LeadMetric label={isTh ? "กำไรขั้นต้นทางเลือก" : "Scenario gross profit"} value={result.scenario.grossProfitSatang === null ? unknownLabel : formatSatangToThb(result.scenario.grossProfitSatang)} valueClassName={profitTone(result.scenario.grossProfitSatang)} />
                <LeadMetric label={isTh ? "ผลต่างกำไรขั้นต้น" : "Gross profit delta"} value={result.delta.grossProfitSatang === null ? unknownLabel : formatSatangToThb(result.delta.grossProfitSatang)} valueClassName={profitTone(result.delta.grossProfitSatang)} />
              </dl>
              <div className="mt-4">
                <ComparisonVarianceChart result={result} testId="report-comparison-chart" />
              </div>
              <p className="mt-4 flex items-center gap-2 rounded-md bg-[var(--px-surface-raised)] px-3 py-2 text-xs leading-5 text-[var(--px-muted)] xl:hidden"><span aria-hidden="true" className="text-base font-semibold text-[var(--px-brand-text)]">↔</span>{isTh ? "เลื่อนตารางในแนวนอนเพื่อดูทุกคอลัมน์" : "Scroll horizontally to view all columns"}</p>
              <div className="mt-2 overflow-x-auto rounded-lg border border-[var(--px-border)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--px-focus)]" role="region" aria-label={isTh ? "ตารางผลการเงิน เลื่อนในแนวนอนได้" : "Financial results table; scrollable horizontally"} tabIndex={0} onKeyDown={(event) => {
                if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                  event.currentTarget.scrollLeft += event.key === "ArrowLeft" ? -48 : 48;
                  event.preventDefault();
                }
              }}>
                <table className="w-full min-w-[520px] text-left text-sm">
                  <caption className="sr-only">{isTh ? "ผลรายได้ กำไรขั้นต้น และอัตรากำไรขั้นต้นของฐานกับทางเลือกจากรายงานนี้" : "Revenue, gross profit, and gross margin comparison between baseline and scenario from this report"}</caption>
                  <thead className="bg-[var(--px-canvas)] text-xs text-[var(--px-muted)]"><tr><th scope="col" className="px-3 py-3 font-semibold">{isTh ? "ตัวชี้วัด" : "Metric"}</th><th scope="col" className="px-3 py-3 font-semibold">{isTh ? "ฐานเปรียบเทียบ" : "Baseline"}</th><th scope="col" className="px-3 py-3 font-semibold">{isTh ? "ทางเลือก" : "Scenario"}</th><th scope="col" className="px-3 py-3 font-semibold">{isTh ? "ผลต่าง (ทางเลือก − ฐาน)" : "Delta (Scenario − Baseline)"}</th></tr></thead>
                  <tbody className="divide-y divide-[var(--px-border)] text-[var(--px-ink)]">
                    <tr><th scope="row" className="px-3 py-3 font-medium">{isTh ? "รายได้" : "Revenue"}</th><td className="px-3 py-3 tabular-nums">{formatSatangToThb(result.baseline.revenueSatang)}</td><td className="px-3 py-3 tabular-nums">{formatSatangToThb(result.scenario.revenueSatang)}</td><td className="px-3 py-3 tabular-nums">{formatSatangToThb(result.delta.revenueSatang)}</td></tr>
                    <tr><th scope="row" className="px-3 py-3 font-medium">{isTh ? "กำไรขั้นต้น" : "Gross profit"}</th><td className="px-3 py-3 tabular-nums">{result.baseline.grossProfitSatang === null ? unknownLabel : formatSatangToThb(result.baseline.grossProfitSatang)}</td><td className="px-3 py-3 tabular-nums">{result.scenario.grossProfitSatang === null ? unknownLabel : formatSatangToThb(result.scenario.grossProfitSatang)}</td><td className="px-3 py-3 tabular-nums">{result.delta.grossProfitSatang === null ? unknownLabel : formatSatangToThb(result.delta.grossProfitSatang)}</td></tr>
                    <tr><th scope="row" className="px-3 py-3 font-medium">{isTh ? "อัตรากำไรขั้นต้น" : "Gross margin"}</th><td className="px-3 py-3 tabular-nums">{result.baseline.grossMargin ? formatRatioPercent(result.baseline.grossMargin) : notComputableLabel}</td><td className="px-3 py-3 tabular-nums">{result.scenario.grossMargin ? formatRatioPercent(result.scenario.grossMargin) : notComputableLabel}</td><td className="px-3 py-3 tabular-nums">{result.delta.grossMarginPercentagePoints ? <><span className="block font-semibold">{formatPercentagePoints(result.delta.grossMarginPercentagePoints, locale)}</span><span className="mt-1 block text-xs text-[var(--px-muted)]">{isTh ? "ค่าอัตราส่วนที่บันทึก" : "Recorded exact ratio"}: {formatExactPercentagePoints(result.delta.grossMarginPercentagePoints)}</span></> : notComputableLabel}</td></tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs leading-5 text-[var(--px-muted)]">{isTh ? "ค่าร้อยละจุดปัดเศษสองตำแหน่งแสดงเพื่ออ่านง่าย พร้อมเศษส่วนที่บันทึกไว้และหน่วย pp" : "Percentage points are rounded to 2 decimals for readability alongside the exact recorded fraction (pp)."}</p>
              <dl className="mt-3 grid min-w-0 gap-x-8 sm:grid-cols-2">
                <Metric label={isTh ? "ต้นทุนขายฐาน" : "Baseline COGS"} value={result.baseline.cogsSatang === null ? unknownLabel : formatSatangToThb(result.baseline.cogsSatang)} />
                <Metric label={isTh ? "ต้นทุนขายทางเลือก" : "Scenario COGS"} value={result.scenario.cogsSatang === null ? unknownLabel : formatSatangToThb(result.scenario.cogsSatang)} />
                <Metric label={isTh ? "ผลต่างต้นทุนขาย" : "COGS delta"} value={result.delta.cogsSatang === null ? unknownLabel : formatSatangToThb(result.delta.cogsSatang)} />
                {result.delta.cogsRelative && <Metric label={isTh ? "ผลต่างต้นทุนขาย (%)" : "COGS delta (%)"} value={formatRatioPercent(result.delta.cogsRelative)} />}
                {result.delta.revenueRelative && <Metric label={isTh ? "ผลต่างรายได้ (%)" : "Revenue delta (%)"} value={formatRatioPercent(result.delta.revenueRelative)} />}
                {result.delta.grossProfitRelative && <Metric label={isTh ? "ผลต่างกำไรขั้นต้น (%)" : "Gross profit delta (%)"} value={formatRatioPercent(result.delta.grossProfitRelative)} />}
                <Metric label={isTh ? "สต็อกคงเหลือฐาน" : "Baseline remaining stock"} value={result.baseline.remainingStock === null ? unknownLabel : `${result.baseline.remainingStock.toLocaleString(numLocale)} ${unitLabel}`} />
                <Metric label={isTh ? "สต็อกคงเหลือทางเลือก" : "Scenario remaining stock"} value={result.scenario.remainingStock === null ? unknownLabel : `${result.scenario.remainingStock.toLocaleString(numLocale)} ${unitLabel}`} />
                <Metric label={isTh ? "ผลต่างสต็อกคงเหลือ" : "Remaining stock delta"} value={result.delta.remainingStock === null ? unknownLabel : `${result.delta.remainingStock.toLocaleString(numLocale)} ${unitLabel}`} />
              </dl>
              {BigInt(result.delta.revenueSatang) > 0n && result.delta.grossProfitSatang !== null && BigInt(result.delta.grossProfitSatang) < 0n && <p className="mt-4 rounded-lg border-l-4 border-[var(--px-negative)] bg-[var(--px-negative-surface)] p-4 text-sm leading-6">{isTh ? "รายได้เพิ่มขึ้นแต่กำไรขั้นต้นลดลง เพราะต้นทุนขายเพิ่มขึ้นมากกว่ารายได้ที่เพิ่ม" : "Revenue increased while gross profit decreased because COGS grew more than revenue."}</p>}
            </>}

            {result.analysisType === "FEASIBILITY" && input.analysisType === "FEASIBILITY" && <>
              <dl className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">
                <LeadMetric label={isTh ? "สถานะเป้าหมาย" : "Target status"} value={formatFeasibilityStatus(result, locale)} />
                <LeadMetric label={isTh ? "ช่วงจำนวนที่เป็นไปได้" : "Feasible quantity range"} value={formatFeasibilityBounds(result, locale)} />
              </dl>
              <div className="mt-4">
                <QuantityBoundsVisualizer result={result} testId="report-feasibility-chart" />
              </div>
              <dl className="mt-4 grid min-w-0 gap-x-8 sm:grid-cols-2">
                <Metric label={isTh ? "ความครบถ้วนของผล" : "Result completeness"} value={result.completeness === "COMPLETE" ? (isTh ? "ครบถ้วน" : "Complete") : (isTh ? "บางส่วน" : "Partial")} />
                <Metric label={isTh ? "ราคา/ชิ้น" : "Unit price"} value={formatSatangToThb(input.unitPriceSatang)} />
                <Metric label={isTh ? "ต้นทุน/ชิ้น" : "Unit cost"} value={input.unitCostSatang === null ? unknownLabel : formatSatangToThb(input.unitCostSatang)} />
                {result.maxGrossProfitSatang != null && <Metric label={isTh ? "กำไรขั้นต้นสูงสุด" : "Maximum gross profit"} value={formatSatangToThb(result.maxGrossProfitSatang)} />}
                {result.shortfallGrossProfitSatang != null && <Metric label={isTh ? "กำไรที่ขาดจากเป้า" : "Gross profit shortfall"} value={formatSatangToThb(result.shortfallGrossProfitSatang)} />}
                {result.bounds.kind === "EMPTY" && <Metric label={isTh ? "เหตุผล" : "Reason"} value={formatFeasibilityNote(result.bounds.reason, locale)} />}
                {result.limitations.map((limitation) => <Metric key={limitation} label={isTh ? "ข้อจำกัด" : "Limitation"} value={formatFeasibilityNote(limitation, locale)} />)}
              </dl>
            </>}

            {result.analysisType === "INVERSE_PRICING" && input.analysisType === "INVERSE_PRICING" && <>
              <dl className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">
                <LeadMetric label={isTh ? "สถานะตามเงื่อนไข" : "Constraint status"} value={savedInverseStatus(result, locale)} valueClassName={result.status === "INFEASIBLE" ? "text-[var(--px-negative-text)]" : result.status === "PARTIAL" ? "text-[var(--px-unknown-text)]" : "text-[var(--px-profit-text)]"} />
                <LeadMetric label={isTh ? "ราคาขั้นต่ำที่ระบบรองรับ" : "Minimum supported unit price"} value={input.salesQuantity === 0 && result.status === "FEASIBLE" && result.supportedPriceInterval.kind === "FINITE" ? (isTh ? "ไม่ต้องเลือกราคาเมื่อจำนวนขายเป็นศูนย์" : "No price required when sales quantity is zero") : result.recommendedUnitPriceSatang === null ? (isTh ? "ไม่มีราคาที่ระบบแสดงได้" : "No displayable price") : formatSatangToThb(result.recommendedUnitPriceSatang)} />
              </dl>
              <div className="mt-4">
                <PriceIntervalVisualizer result={result} testId="report-inverse-chart" />
              </div>
              <dl className="mt-4 grid min-w-0 gap-x-8 sm:grid-cols-2">
                <Metric label={isTh ? "เป้ากำไรขั้นต้นขั้นต่ำ" : "Minimum gross profit target"} value={input.minimumGrossProfitSatang === null ? notSetLabel : formatSatangToThb(input.minimumGrossProfitSatang)} />
                <Metric label={isTh ? "ราคาขั้นต่ำจากเป้ากำไร ก่อนใช้กรอบธุรกิจ" : "Minimum required price before business bounds"} value={result.minimumRequiredUnitPriceSatang === null ? notDeterminableLabel : formatSatangToThb(result.minimumRequiredUnitPriceSatang)} />
                <Metric label={isTh ? "ช่วงราคาตามกรอบธุรกิจ" : "Business price interval"} value={savedIntervalDescription(result.businessPriceInterval, locale)} />
                <Metric label={isTh ? "ช่วงราคาที่ระบบรองรับ" : "Supported price interval"} value={savedIntervalDescription(result.supportedPriceInterval, locale)} />
                <Metric label={isTh ? "กำไรขั้นต้นสูงกว่าเป้า" : "Gross profit surplus"} value={result.grossProfitSurplusSatang === null ? notDeterminableLabel : formatSatangToThb(result.grossProfitSurplusSatang)} />
                <Metric label={isTh ? "กำไรขั้นต้นที่ยังขาดจากเป้า" : "Gross profit shortfall"} value={result.grossProfitShortfallSatang === null ? notDeterminableLabel : formatSatangToThb(result.grossProfitShortfallSatang)} />
                {result.result && <>
                  <Metric label={isTh ? "ราคาที่ใช้คำนวณ" : "Evaluated unit price"} value={result.result.unitPriceSatang === null ? (isTh ? "ไม่มีราคาที่ต้องระบุเมื่อจำนวนขายเป็นศูนย์" : "No unit price needed when sales quantity is zero") : formatSatangToThb(result.result.unitPriceSatang)} />
                  <Metric label={isTh ? "รายรับ" : "Revenue"} value={formatSatangToThb(result.result.revenueSatang)} />
                  <Metric label={isTh ? "ต้นทุนขาย" : "COGS"} value={result.result.cogsSatang === null ? notDeterminableLabel : formatSatangToThb(result.result.cogsSatang)} />
                  <Metric label={isTh ? "กำไรขั้นต้น" : "Gross profit"} value={result.result.grossProfitSatang === null ? notDeterminableLabel : formatSatangToThb(result.result.grossProfitSatang)} valueClassName={profitTone(result.result.grossProfitSatang)} />
                  <Metric label={isTh ? "อัตรากำไรขั้นต้น" : "Gross margin"} value={result.result.grossMargin === null ? (isTh ? "คำนวณไม่ได้ เพราะรายรับเป็นศูนย์" : "Not computable because revenue is zero") : formatRatioPercent(result.result.grossMargin)} />
                  <Metric label={isTh ? "ความครบถ้วนของผล" : "Result completeness"} value={result.result.completeness === "COMPLETE" ? (isTh ? "ครบถ้วน" : "Complete") : (isTh ? "บางส่วน" : "Partial")} />
                </>}
                {result.limitations.map((limitation) => <Metric key={limitation} label={isTh ? "ข้อจำกัด" : "Limitation"} value={formatInverseLimitation(limitation, locale)} />)}
              </dl>
              <p className="mt-4 rounded-lg border-l-2 border-[var(--px-border-strong)] bg-[var(--px-surface-raised)] p-4 text-sm leading-6">{isTh ? "จำนวนขายในภาพบันทึกเป็นสมมติฐานคงที่ ผลนี้ไม่จำลองการตอบสนองของลูกค้าต่อราคา และไม่ใช่การพยากรณ์หรือข้อสรุปเชิงสาเหตุ" : "Sales quantity in this snapshot is a fixed assumption. This result does not model customer price elasticity and is not a forecast or causal claim."}</p>
            </>}

            {result.analysisType === "SENSITIVITY" && input.analysisType === "SENSITIVITY" && <>
              <dl className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">
                <LeadMetric label={isTh ? "กำไรขั้นต้นฐาน" : "Baseline gross profit"} value={formatSatangToThb(result.baseline.grossProfitSatang ?? "0")} />
                <LeadMetric label={isTh ? "เป้ากำไรขั้นต้น" : "Gross profit target"} value={result.minimumGrossProfitSatang === null ? notSetLabel : formatSatangToThb(result.minimumGrossProfitSatang)} />
              </dl>
              <div className="mt-4">
                <SensitivityNumericChart result={result} testId="report-sensitivity-chart" />
              </div>
              <div className="mt-4 overflow-x-auto" tabIndex={0}>
                <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--px-border)] text-[var(--px-muted)]">
                      <th className="py-2 pr-3">{isTh ? "ค่าแกน" : "Axis value"} ({result.axis})</th>
                      <th className="py-2 pr-3">{isTh ? "กำไรขั้นต้น" : "Gross profit"}</th>
                      <th className="py-2 pr-3">{isTh ? "Δ กำไรเทียบฐาน" : "Δ vs baseline"}</th>
                      <th className="py-2 pr-3">{isTh ? "ส่วนต่างเทียบเป้า" : "Headroom vs target"}</th>
                      <th className="py-2">{isTh ? "สถานะเป้า" : "Target status"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.points.map((pt, idx) => (
                      <tr key={idx} className={`border-b border-[var(--px-border)] ${pt.isBaseline ? "bg-[var(--px-surface-raised)] font-semibold" : ""}`}>
                        <td className="py-2 pr-3 tabular-nums">
                          {result.axis === "SALES_QUANTITY" ? `${Number(pt.axisValue).toLocaleString(numLocale)} ${unitLabel}` : formatSatangToThb(String(pt.axisValue))}
                          {pt.isBaseline ? (isTh ? " (ฐาน)" : " (Baseline)") : ""}
                        </td>
                        <td className="py-2 pr-3 tabular-nums">{formatSatangToThb(pt.result.grossProfitSatang ?? "0")}</td>
                        <td className="py-2 pr-3 tabular-nums">{formatSatangToThb(pt.deltaGrossProfitSatang)}</td>
                        <td className="py-2 pr-3 tabular-nums">{pt.targetHeadroomSatang === null ? "—" : formatSatangToThb(pt.targetHeadroomSatang)}</td>
                        <td className="py-2">{pt.targetStatus === "MET" ? (isTh ? "ถึงเป้า" : "Target met") : pt.targetStatus === "NOT_MET" ? (isTh ? "ต่ำกว่าเป้า" : "Below target") : (isTh ? "ไม่ระบุเป้า" : "No target")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 rounded-lg border-l-2 border-[var(--px-border-strong)] bg-[var(--px-surface-raised)] p-4 text-sm leading-6">
                {isTh
                  ? "การวิเคราะห์ความอ่อนไหวปรับเปลี่ยนทีละ 1 ตัวแปรโดยคงสมมติฐานอื่นไว้คงที่ ไม่จำลองความยืดหยุ่นของอุปสงค์และไม่ใช่การพยากรณ์"
                  : "Sensitivity analysis varies one parameter at a time while holding other assumptions constant. It does not model demand elasticity and is not a forecast."}
              </p>
            </>}
        </section>

        <aside className={`min-w-0 ${embedded ? "grid items-start gap-2.5 md:grid-cols-2" : "grid items-start gap-2.5 md:grid-cols-2 xl:grid-cols-1"}`} aria-label={isTh ? "ข้อมูลและสมมติฐานของรายงาน" : "Report inputs and assumptions"}>
          <section className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-3">
            <h2 className="border-b border-[var(--px-border)] pb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--px-muted)]">{isTh ? "ข้อมูลตั้งต้น" : "Inputs"}</h2>
            <dl className={`mt-2 grid gap-x-4 gap-y-0.5 text-xs ${embedded ? "grid-cols-2" : "grid-cols-2 xl:grid-cols-1"}`}>
              {input.analysisType === "ANALYSIS" && <>
                <Metric label={isTh ? "ราคาขายต่อชิ้น" : "Unit price"} value={formatSatangToThb(input.unitPriceSatang)} />
                <Metric label={isTh ? "ต้นทุนต่อชิ้น" : "Unit cost"} value={input.unitCostSatang === null ? unknownLabel : formatSatangToThb(input.unitCostSatang)} />
                <Metric label={isTh ? "จำนวนขาย" : "Sales quantity"} value={`${input.salesQuantity.toLocaleString(numLocale)} ${unitLabel}`} />
                <Metric label={isTh ? "สต็อกที่ระบุ" : "Specified stock"} value={stockDescription(input.availableStock, locale)} />
              </>}
              {input.analysisType === "COMPARISON" && <>
                <Metric label={isTh ? "ราคาฐานต่อชิ้น" : "Baseline unit price"} value={formatSatangToThb(input.baseline.unitPriceSatang)} />
                <Metric label={isTh ? "ต้นทุนฐานต่อชิ้น" : "Baseline unit cost"} value={input.baseline.unitCostSatang === null ? unknownLabel : formatSatangToThb(input.baseline.unitCostSatang)} />
                <Metric label={isTh ? "จำนวนขายฐาน" : "Baseline sales quantity"} value={`${input.baseline.salesQuantity.toLocaleString(numLocale)} ${unitLabel}`} />
                <Metric label={isTh ? "สต็อกฐาน" : "Baseline stock"} value={stockDescription(input.baseline.availableStock, locale)} />
                <Metric label={isTh ? "เจตนาราคาทางเลือก" : "Scenario price intent"} value={comparisonPriceIntent(input, locale)} />
                <Metric label={isTh ? "ต้นทุนทางเลือกต่อชิ้น" : "Scenario unit cost"} value={input.scenario.unitCostSatang === null ? unknownLabel : formatSatangToThb(input.scenario.unitCostSatang)} />
                <Metric label={isTh ? "จำนวนขายทางเลือก" : "Scenario sales quantity"} value={`${input.scenario.salesQuantity.toLocaleString(numLocale)} ${unitLabel}`} />
                <Metric label={isTh ? "สต็อกทางเลือก" : "Scenario stock"} value={stockDescription(input.scenario.availableStock, locale)} />
              </>}
              {input.analysisType === "FEASIBILITY" && <>
                <Metric label={isTh ? "ราคาขายต่อชิ้น" : "Unit price"} value={formatSatangToThb(input.unitPriceSatang)} />
                <Metric label={isTh ? "ต้นทุนต่อชิ้น" : "Unit cost"} value={input.unitCostSatang === null ? unknownLabel : formatSatangToThb(input.unitCostSatang)} />
                <Metric label={isTh ? "เงื่อนไขสต็อก" : "Stock constraint"} value={input.stockConstraint === "NOT_APPLICABLE" ? (isTh ? "ไม่ใช้สต็อกเป็นเงื่อนไข" : "Not applicable") : input.stockConstraint === "UNKNOWN" || (input.stockConstraint === undefined && input.availableStock === null) ? (isTh ? "ไม่ทราบสต็อก" : "Unknown stock") : (isTh ? "ใช้สต็อกเป็นเงื่อนไข" : "Enforce stock cap")} />
                <Metric label={isTh ? "สต็อกที่ระบุ" : "Specified stock"} value={input.availableStock === null ? notSpecifiedLabel : `${input.availableStock.toLocaleString(numLocale)} ${unitLabel}`} />
                <Metric label={isTh ? "เป้ารายได้ขั้นต่ำ" : "Minimum revenue target"} value={input.minimumRevenueSatang === null ? notSetLabel : formatSatangToThb(input.minimumRevenueSatang)} />
                <Metric label={isTh ? "เป้ากำไรขั้นต้นขั้นต่ำ" : "Minimum gross profit target"} value={input.minimumGrossProfitSatang === null ? notSetLabel : formatSatangToThb(input.minimumGrossProfitSatang)} />
              </>}
              {input.analysisType === "INVERSE_PRICING" && <>
                <Metric label={isTh ? "ต้นทุนต่อชิ้น" : "Unit cost"} value={input.unitCostSatang === null ? unknownLabel : formatSatangToThb(input.unitCostSatang)} />
                <Metric label={isTh ? "จำนวนขายคงที่" : "Fixed sales quantity"} value={`${input.salesQuantity.toLocaleString(numLocale)} ${unitLabel}`} />
                <Metric label={isTh ? "เป้ากำไรขั้นต้นขั้นต่ำ" : "Minimum gross profit target"} value={input.minimumGrossProfitSatang === null ? notSetLabel : formatSatangToThb(input.minimumGrossProfitSatang)} />
                <Metric label={isTh ? "ราคาขั้นต่ำของธุรกิจ" : "Business minimum price"} value={input.minimumUnitPriceSatang == null ? notSetLabel : formatSatangToThb(input.minimumUnitPriceSatang)} />
                <Metric label={isTh ? "ราคาสูงสุดของธุรกิจ" : "Business maximum price"} value={input.maximumUnitPriceSatang == null ? notSetLabel : formatSatangToThb(input.maximumUnitPriceSatang)} />
              </>}
              {input.analysisType === "SENSITIVITY" && <>
                <Metric label={isTh ? "ราคาขายฐาน" : "Baseline unit price"} value={formatSatangToThb(input.baseline.unitPriceSatang)} />
                <Metric label={isTh ? "ต้นทุนฐาน" : "Baseline unit cost"} value={formatSatangToThb(input.baseline.unitCostSatang)} />
                <Metric label={isTh ? "จำนวนขายฐาน" : "Baseline sales quantity"} value={`${input.baseline.salesQuantity.toLocaleString(numLocale)} ${unitLabel}`} />
                <Metric label={isTh ? "สต็อกฐาน" : "Baseline stock"} value={stockDescription(input.baseline.availableStock, locale)} />
                <Metric label={isTh ? "แกนที่ทดสอบ" : "Tested axis"} value={input.sweep.axis} />
                <Metric label={isTh ? "จำนวนจุดทดสอบ" : "Test points"} value={`${input.sweep.axis === "SALES_QUANTITY" ? input.sweep.values.length : input.sweep.valuesSatang.length} ${isTh ? "จุด" : "points"}`} />
                <Metric label={isTh ? "เป้ากำไรขั้นต้นขั้นต่ำ" : "Minimum gross profit target"} value={input.minimumGrossProfitSatang === null ? notSetLabel : formatSatangToThb(input.minimumGrossProfitSatang)} />
              </>}
            </dl>
          </section>

          <section className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-3">
            <h2 className="border-b border-[var(--px-border)] pb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--px-muted)]">{isTh ? "บริบท สมมติฐาน และข้อจำกัด" : "Context, Assumptions & Limitations"}</h2>
            <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
              <div><dt className="text-[11px] text-[var(--px-muted)]">{isTh ? "ช่วงเวลา" : "Horizon"}</dt><dd className="mt-0.5 font-medium">{input.context.horizonDays} {isTh ? "วัน" : "days"}</dd></div>
              <div><dt className="text-[11px] text-[var(--px-muted)]">{isTh ? "แหล่งข้อมูล" : "Data source"}</dt><dd className="mt-0.5 font-medium">{input.context.source === "DEMO" ? (isTh ? "ข้อมูลสาธิตสังเคราะห์" : "Synthetic demo data") : (isTh ? "ข้อมูลที่ผู้ใช้กรอก" : "User-entered data")}</dd></div>
              <div><dt className="text-[11px] text-[var(--px-muted)]">{isTh ? "หลักฐานจำนวนขาย" : "Quantity evidence"}</dt><dd className="mt-0.5 font-medium">{input.context.quantityEvidence === "ASSUMPTION" ? (isTh ? "สมมติฐานสำหรับการจำลอง" : "Simulation assumption") : (isTh ? "ข้อมูลย้อนหลังที่รายงาน" : "Reported historical data")}</dd></div>
              <div><dt className="text-[11px] text-[var(--px-muted)]">{isTh ? "สินค้า" : "Product"}</dt><dd className="mt-0.5 break-words font-medium">{input.context.productLabel || (isTh ? "ไม่ได้ระบุ" : "Not specified")}</dd></div>
            </dl>
            <p className="mt-2.5 border-t border-[var(--px-border)] pt-2 text-[11px] leading-4 text-[var(--px-muted)]">
              {isTh
                ? "ข้อจำกัด: กำไรขั้นต้นไม่รวมค่าใช้จ่ายดำเนินงาน ภาษี หรือกระแสเงินสด จำนวนขายเป็นข้อมูลที่ระบุ ไม่ใช่การพยากรณ์อุปสงค์"
                : "Limitations: Gross profit excludes operating expenses, taxes, and cash flow. Sales quantity is a user-specified input, not a demand forecast."}
            </p>
          </section>
        </aside>
      </div>

      <dialog ref={dialogRef} onCancel={(event) => { event.preventDefault(); closeReplaceDialog(); }} className="fixed inset-0 m-auto w-[min(92vw,28rem)] rounded-xl border border-[var(--px-border)] bg-[var(--px-surface)] p-0 text-[var(--px-ink)] shadow-2xl backdrop:bg-[var(--px-backdrop)]" aria-labelledby="replace-draft-title">
        <div className="p-5 sm:p-6">
          <p className="text-sm font-semibold text-[var(--px-brand-text)]">{isTh ? "ใช้ข้อมูลจากภาพบันทึกเดิม" : "Use saved snapshot"}</p>
          <h2 id="replace-draft-title" className="mt-1 text-lg font-semibold">{isTh ? "แทนที่แบบร่างปัจจุบันหรือไม่" : "Replace current draft?"}</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--px-muted)]">{isTh ? "การใช้ข้อมูลจากรายงานนี้จะแทนที่แบบร่างที่กำลังแก้ไขอยู่ และจะต้องคำนวณผลใหม่" : "Loading this report will replace your current draft and require re-running the evaluation."}</p>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <DsButton type="button" variant="secondary" autoFocus onClick={closeReplaceDialog} className="min-h-11 rounded-lg px-4">{isTh ? "ยกเลิก" : "Cancel"}</DsButton>
            <DsButton type="button" variant="primary" onClick={replaceDraft} className="min-h-11 rounded-lg px-4">{isTh ? "แทนที่แบบร่าง" : "Replace draft"}</DsButton>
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
