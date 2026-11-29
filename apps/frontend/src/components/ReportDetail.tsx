"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ExperimentRecordSchema, type EvaluationInput, type ExperimentRecord } from "@pronexia/contracts";
import { useDraftTransfer } from "./DraftTransfer";
import { formatFeasibilityBounds, formatFeasibilityNote, formatFeasibilityStatus, formatRatioPercent, formatSatangToThb } from "../lib/format";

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
  return <div className="border-b border-[#EEF0EC] py-3"><dt className="text-sm text-[#58635A]">{label}</dt><dd className={`mt-1 font-semibold tabular-nums ${valueClassName ?? "text-[var(--px-graphite)]"}`}>{value}</dd></div>;
}

export function ReportDetail() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const { transferInput, draftDirty } = useDraftTransfer();
  const [record, setRecord] = useState<ExperimentRecord | null>(null);
  const [status, setStatus] = useState<"LOADING" | "READY" | "ERROR">("LOADING");
  const [error, setError] = useState<string | null>(null);
  const [retryRevision, setRetryRevision] = useState(0);
  const [replaceRequested, setReplaceRequested] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const reuseButtonRef = useRef<HTMLButtonElement>(null);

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

  if (status === "LOADING") return <main className="mx-auto max-w-4xl px-4 py-10"><p role="status" className="text-sm text-[#647067]">กำลังเปิดรายงาน…</p></main>;
  if (status === "ERROR" || !record) return <main className="mx-auto max-w-4xl px-4 py-10"><Link href="/reports" className="text-sm text-[var(--px-forest)] underline">กลับไปหน้ารายงาน</Link><p role="alert" className="mt-4 text-sm text-[var(--px-negative)]">{error}</p><button type="button" onClick={() => { setError(null); setStatus("LOADING"); setRetryRevision((revision) => revision + 1); }} className="mt-3 rounded-md border border-[#BFC7BE] px-3 py-2 text-sm">ลองโหลดอีกครั้ง</button></main>;

  const input = record.inputSnapshot;
  const result = record.resultSnapshot;
  const analysisTitle = { ANALYSIS: "ผลวิเคราะห์การเงิน", COMPARISON: "ผลเปรียบเทียบทางเลือก", FEASIBILITY: "ผลประเมินเป้าหมาย" }[result.analysisType];

  function reuse() {
    if (draftDirty) {
      setReplaceRequested(true);
      return;
    }
    replaceDraft();
  }

  function replaceDraft() {
    setReplaceRequested(false);
    transferInput(input);
    router.push("/");
  }

  function closeReplaceDialog() {
    setReplaceRequested(false);
    requestAnimationFrame(() => reuseButtonRef.current?.focus());
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><Link href="/reports" className="text-sm font-medium text-[var(--px-forest)] underline underline-offset-2">← กลับไปหน้ารายงาน</Link><button ref={reuseButtonRef} type="button" onClick={reuse} className="rounded-md bg-[var(--px-forest)] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D492F]">ใช้ข้อมูลนี้เป็นร่างใหม่</button></div>
      <header className="rounded-xl border border-[#D7DCD4] bg-white p-5 sm:p-6">
        <p className="text-xs font-medium text-[#647067]">{analysisTitle}</p><h1 className="mt-1 text-2xl font-semibold tracking-tight">{record.title || "รายงานไม่มีชื่อ"}</h1>
        <p className="mt-2 text-sm text-[#58635A]">บันทึกเมื่อ {timestamp.format(new Date(record.createdAt))} · แบบจำลอง {record.modelVersion} · รูปแบบข้อมูล {record.schemaVersion}</p>
        <p className="mt-4 rounded-md bg-[#F1F2EE] px-3 py-2 text-xs leading-5 text-[#465148]">รายงานนี้แสดงผลจากข้อมูลต้นฉบับที่บันทึกไว้ ไม่มีการคำนวณผลย้อนหลัง</p>
      </header>

      <section className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="rounded-xl border border-[#D7DCD4] bg-white p-5 sm:p-6">
          <h2 className="font-semibold">{analysisTitle}</h2>
          {result.analysisType === "ANALYSIS" && input.analysisType === "ANALYSIS" && <dl className="mt-3 grid gap-x-8 sm:grid-cols-2"><Metric label="รายได้" value={formatSatangToThb(result.result.revenueSatang)} valueClassName="text-[var(--px-revenue-text)]" /><Metric label="ต้นทุนขาย" value={result.result.cogsSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.result.cogsSatang)} valueClassName="text-[var(--px-cost-text)]" /><Metric label="กำไรขั้นต้น" value={result.result.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.result.grossProfitSatang)} valueClassName={result.result.grossProfitSatang !== null && BigInt(result.result.grossProfitSatang) < 0n ? "text-[var(--px-negative)]" : "text-[var(--px-profit-text)]"} /><Metric label="อัตรากำไรขั้นต้น" value={result.result.grossMargin ? formatRatioPercent(result.result.grossMargin) : "คำนวณไม่ได้"} /><Metric label="จำนวนขาย" value={`${input.salesQuantity.toLocaleString("th-TH")} ชิ้น`} /><Metric label="สินค้าคงเหลือหลังขาย" value={result.result.remainingStock === null ? "ไม่ระบุ" : `${result.result.remainingStock.toLocaleString("th-TH")} ชิ้น`} /><Metric label="ความครบถ้วนของผล" value={result.result.completeness === "COMPLETE" ? "ครบถ้วน" : "บางส่วน"} />{result.result.unavailable.map((item) => <Metric key={item.metric} label={item.metric} value={item.reason} />)}</dl>}
          {result.analysisType === "COMPARISON" && <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm"><thead><tr className="border-b border-[#D7DCD4] text-xs text-[#58635A]"><th className="py-2 pr-3">ตัวชี้วัด</th><th className="py-2 pr-3">ฐานเปรียบเทียบ</th><th className="py-2 pr-3">ทางเลือก</th><th className="py-2">ผลต่าง (ทางเลือก − ฐาน)</th></tr></thead><tbody className="divide-y divide-[#EEF0EC]"><tr><th scope="row" className="py-3 pr-3 font-medium">รายได้</th><td className="py-3 pr-3">{formatSatangToThb(result.baseline.revenueSatang)}</td><td className="py-3 pr-3">{formatSatangToThb(result.scenario.revenueSatang)}</td><td className="py-3">{formatSatangToThb(result.delta.revenueSatang)}</td></tr><tr><th scope="row" className="py-3 pr-3 font-medium">กำไรขั้นต้น</th><td className="py-3 pr-3">{result.baseline.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.baseline.grossProfitSatang)}</td><td className="py-3 pr-3">{result.scenario.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.scenario.grossProfitSatang)}</td><td className="py-3">{result.delta.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(result.delta.grossProfitSatang)}</td></tr><tr><th scope="row" className="py-3 pr-3 font-medium">อัตรากำไรขั้นต้น</th><td className="py-3 pr-3">{result.baseline.grossMargin ? formatRatioPercent(result.baseline.grossMargin) : "คำนวณไม่ได้"}</td><td className="py-3 pr-3">{result.scenario.grossMargin ? formatRatioPercent(result.scenario.grossMargin) : "คำนวณไม่ได้"}</td><td className="py-3">{result.delta.grossMarginPercentagePoints ? `${result.delta.grossMarginPercentagePoints.numerator}/${result.delta.grossMarginPercentagePoints.denominator} pp` : "คำนวณไม่ได้"}</td></tr></tbody></table><p className="mt-3 text-xs text-[#647067]">หน่วย pp ใช้ค่าร้อยละจุดที่ระบบคำนวณไว้โดยตรง</p></div>}
          {result.analysisType === "COMPARISON" && <>
            <dl className="mt-4 grid gap-x-8 sm:grid-cols-2">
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
            {BigInt(result.delta.revenueSatang) > 0n && result.delta.grossProfitSatang !== null && BigInt(result.delta.grossProfitSatang) < 0n && <p className="mt-3 rounded-md bg-[#F1F2EE] p-3 text-sm leading-6 text-[#465148]">รายได้เพิ่มขึ้นแต่กำไรขั้นต้นลดลง เพราะต้นทุนขายเพิ่มขึ้นมากกว่ารายได้ที่เพิ่ม</p>}
          </>}
          {result.analysisType === "FEASIBILITY" && input.analysisType === "FEASIBILITY" && (
            <dl className="mt-3 grid gap-x-8 sm:grid-cols-2">
              <Metric label="สถานะ" value={formatFeasibilityStatus(result)} />
              <Metric label="ช่วงจำนวนที่เป็นไปได้" value={formatFeasibilityBounds(result)} />
              <Metric label="ความครบถ้วนของผล" value={result.completeness === "COMPLETE" ? "ครบถ้วน" : "บางส่วน"} />
              <Metric label="ราคา/ชิ้น" value={formatSatangToThb(input.unitPriceSatang)} />
              <Metric label="ต้นทุน/ชิ้น" value={input.unitCostSatang === null ? "ไม่ทราบ" : formatSatangToThb(input.unitCostSatang)} />
              {result.maxGrossProfitSatang != null && <Metric label="กำไรขั้นต้นสูงสุด" value={formatSatangToThb(result.maxGrossProfitSatang)} />}
              {result.shortfallGrossProfitSatang != null && <Metric label="กำไรที่ขาดจากเป้า" value={formatSatangToThb(result.shortfallGrossProfitSatang)} />}
              {result.bounds.kind === "EMPTY" && <Metric label="เหตุผล" value={formatFeasibilityNote(result.bounds.reason)} />}
              {result.limitations.map((limitation) => <Metric key={limitation} label="ข้อจำกัด" value={formatFeasibilityNote(limitation)} />)}
            </dl>
          )}
        </div>

        <aside className="space-y-4">
          <section className="rounded-xl border border-[#D7DCD4] bg-white p-5">
            <h2 className="font-semibold">ข้อมูลตั้งต้น</h2>
            <dl className="mt-3 space-y-2 text-sm">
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
            </dl>
          </section>
          <section className="rounded-xl border border-[#D7DCD4] bg-white p-5"><h2 className="font-semibold">บริบทและสมมติฐาน</h2><dl className="mt-3 space-y-3 text-sm"><div><dt className="text-xs text-[#647067]">ช่วงเวลา</dt><dd className="mt-0.5">{input.context.horizonDays} วัน</dd></div><div><dt className="text-xs text-[#647067]">แหล่งข้อมูล</dt><dd className="mt-0.5">{input.context.source === "DEMO" ? "ข้อมูลสาธิตสังเคราะห์" : "ข้อมูลที่ผู้ใช้กรอก"}</dd></div><div><dt className="text-xs text-[#647067]">หลักฐานจำนวนขาย</dt><dd className="mt-0.5">{input.context.quantityEvidence === "ASSUMPTION" ? "สมมติฐานสำหรับการจำลอง" : "ข้อมูลย้อนหลังที่รายงาน"}</dd></div><div><dt className="text-xs text-[#647067]">สินค้า</dt><dd className="mt-0.5">{input.context.productLabel || "ไม่ได้ระบุ"}</dd></div></dl></section>
          <section className="rounded-xl border border-[#D7DCD4] bg-white p-5"><h2 className="font-semibold">ข้อจำกัด</h2><p className="mt-2 text-sm leading-6 text-[#58635A]">กำไรขั้นต้นไม่รวมค่าใช้จ่ายดำเนินงาน ภาษี หรือกระแสเงินสด จำนวนขายเป็นข้อมูลที่ระบุ ไม่ใช่การพยากรณ์อุปสงค์</p></section>
        </aside>
      </section>
      <dialog ref={dialogRef} onCancel={(event) => { event.preventDefault(); closeReplaceDialog(); }} className="fixed inset-0 m-auto w-[min(92vw,28rem)] rounded-xl border border-[#C9D0C8] bg-white p-0 text-[var(--px-graphite)] shadow-xl backdrop:bg-[#171D19]/45" aria-labelledby="replace-draft-title">
        <div className="p-5"><h2 id="replace-draft-title" className="text-lg font-semibold">แทนที่แบบร่างปัจจุบันหรือไม่</h2><p className="mt-2 text-sm leading-6 text-[#58635A]">การใช้ข้อมูลจากรายงานนี้จะแทนที่แบบร่างที่กำลังแก้ไขอยู่ และจะต้องคำนวณผลใหม่</p><div className="mt-5 flex flex-wrap justify-end gap-2"><button type="button" autoFocus onClick={closeReplaceDialog} className="rounded-md border border-[#BFC7BE] px-3 py-2 text-sm">ยกเลิก</button><button type="button" onClick={replaceDraft} className="rounded-md bg-[var(--px-forest)] px-3 py-2 text-sm font-semibold text-white">แทนที่แบบร่าง</button></div></div>
      </dialog>
    </main>
  );
}
