"use client";

import Link from "next/link";
import { useState } from "react";
import { ExperimentRecordSchema, SaveRequestSchema, type EvaluationEnvelope } from "@pronexia/contracts";
import { useDraftTransfer, type PendingSave } from "./DraftTransfer";

type SaveState =
  | { status: "IDLE" }
  | { status: "SAVING"; sourceRequestId: string }
  | { status: "UNKNOWN"; sourceRequestId: string; message: string }
  | { status: "SAVED"; sourceRequestId: string; recordId: string }
  | { status: "FAILED"; sourceRequestId: string; message: string };

export function ReportSaveControl({ envelope, canSave, idPrefix }: { envelope: EvaluationEnvelope | null; canSave: boolean; idPrefix: string }) {
  const { pendingSave, setPendingSave } = useDraftTransfer();
  const [title, setTitle] = useState("");
  const [state, setState] = useState<SaveState>(() => {
    if (!pendingSave) return { status: "IDLE" };
    const sourceRequestId = pendingSave.intent.evaluation.requestId;
    return pendingSave.status === "UNKNOWN"
      ? { status: "UNKNOWN", sourceRequestId, message: "ไม่ทราบว่าบันทึกสำเร็จหรือไม่ โปรดลองส่งคำขอเดิมอีกครั้ง" }
      : { status: "SAVING", sourceRequestId };
  });

  async function send(intent: (typeof SaveRequestSchema)["_output"]) {
    const active: PendingSave = { intent, status: "SAVING" };
    setPendingSave(active);
    setState({ status: "SAVING", sourceRequestId: intent.evaluation.requestId });
    try {
      const response = await fetch("/api/v1/experiments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(intent),
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) {
        const message = response.status >= 500 || response.status === 408
          ? "ไม่ทราบว่าบันทึกสำเร็จหรือไม่ โปรดลองส่งคำขอเดิมอีกครั้ง"
          : `บันทึกไม่สำเร็จ (HTTP ${response.status})`;
        if (response.status >= 500 || response.status === 408) {
          setPendingSave({ intent, status: "UNKNOWN" });
          setState({ status: "UNKNOWN", sourceRequestId: intent.evaluation.requestId, message });
        } else {
          setPendingSave(null);
          setState({ status: "FAILED", sourceRequestId: intent.evaluation.requestId, message });
        }
        return;
      }
      const parsed = ExperimentRecordSchema.safeParse(await response.json());
      if (!parsed.success || parsed.data.saveRequestId !== intent.saveRequestId || parsed.data.inputSnapshot.analysisType !== intent.evaluation.inputSnapshot.analysisType || parsed.data.resultSnapshot.analysisType !== intent.evaluation.resultSnapshot.analysisType) {
        setPendingSave({ intent, status: "UNKNOWN" });
        setState({ status: "UNKNOWN", sourceRequestId: intent.evaluation.requestId, message: "ได้รับคำตอบที่ยืนยันรายงานไม่ได้ โปรดตรวจสอบใน Reports" });
        return;
      }
      setState({ status: "SAVED", sourceRequestId: intent.evaluation.requestId, recordId: parsed.data.id });
      setPendingSave(null);
    } catch {
      setPendingSave({ intent, status: "UNKNOWN" });
      setState({ status: "UNKNOWN", sourceRequestId: intent.evaluation.requestId, message: "การเชื่อมต่อขาดหาย จึงยังยืนยันผลบันทึกไม่ได้" });
    }
  }

  function saveCurrent() {
    if (!envelope || !canSave || pendingSave) return;
    const normalizedTitle = title.trim();
    if (normalizedTitle.length > 120) {
      setState({ status: "FAILED", sourceRequestId: envelope.requestId, message: "ชื่อรายงานต้องไม่เกิน 120 ตัวอักษร" });
      return;
    }
    const intent: (typeof SaveRequestSchema)["_output"] = {
      saveRequestId: crypto.randomUUID(),
      title: normalizedTitle || null,
      evaluation: envelope,
    };
    void send(intent);
  }

  const activeRequestId = envelope?.requestId ?? null;
  const retryIntent = pendingSave?.status === "UNKNOWN" ? pendingSave.intent : null;
  const requestPending = pendingSave !== null;

  return (
    <section className="mt-4 rounded-lg border border-[#D7DCD4] bg-white p-4" aria-labelledby={`${idPrefix}-save-report-title`}>
      <h3 id={`${idPrefix}-save-report-title`} className="text-sm font-semibold">บันทึกผลการวิเคราะห์</h3>
      <p className="mt-1 text-xs leading-5 text-[#58635A]">บันทึกเมื่อคุณเลือกเท่านั้น รายงานเก็บภาพข้อมูลและผลที่คำนวณไว้ ณ เวลานั้น</p>
      {pendingSave?.status === "SAVING" && <p role="status" className="mt-3 text-sm text-[#275B3C]">กำลังบันทึกผลชุดที่เลือกไว้…</p>}
      {pendingSave?.status === "UNKNOWN" && <p role="alert" className="mt-3 text-sm text-[#8A4B08]">{state.status === "UNKNOWN" && state.sourceRequestId === pendingSave.intent.evaluation.requestId ? state.message : "ไม่ทราบว่าบันทึกสำเร็จหรือไม่ โปรดลองส่งคำขอเดิมอีกครั้ง"}{pendingSave.intent.evaluation.requestId !== activeRequestId ? " (คำขอจากผลชุดก่อนหน้า)" : ""}</p>}
      {state.status === "FAILED" && <p role="alert" className="mt-3 text-sm text-[var(--px-negative)]">{state.message}{state.sourceRequestId !== activeRequestId ? " (ผลชุดก่อนหน้า)" : ""}</p>}
      {state.status === "SAVED" && <p role="status" className="mt-3 text-sm text-[#275B3C]">บันทึกผลการวิเคราะห์แล้ว · <Link className="underline" href={`/reports/${state.recordId}`}>เปิดรายงาน</Link></p>}
      {state.status === "SAVED" && state.sourceRequestId !== activeRequestId && <p className="mt-1 text-xs text-[#58635A]">รายงานที่บันทึกเป็นผลชุดก่อนหน้า การแก้ไขปัจจุบันยังไม่ถูกบันทึก</p>}
      {pendingSave?.status === "UNKNOWN" && retryIntent && <button type="button" onClick={() => void send(retryIntent)} className="mt-3 rounded-md border border-[#A6B0A6] px-3 py-2 text-sm font-medium hover:bg-[#F3F5F1]">ส่งคำขอบันทึกเดิมอีกครั้ง</button>}
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor={`${idPrefix}-report-title`}>ชื่อรายงาน (ไม่บังคับ)</label>
        <input id={`${idPrefix}-report-title`} value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} placeholder="ตั้งชื่อรายงาน (ไม่บังคับ)" className="min-w-0 flex-1 rounded-md border border-[#BFC7BE] px-3 py-2 text-sm focus:border-[var(--px-forest)]" />
        <button type="button" disabled={!envelope || !canSave || requestPending} onClick={saveCurrent} className="rounded-md bg-[var(--px-forest)] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D492F] disabled:cursor-not-allowed disabled:opacity-50">
          {pendingSave?.status === "SAVING" && pendingSave.intent.evaluation.requestId === activeRequestId ? "กำลังบันทึก…" : "บันทึกรายงาน"}
        </button>
      </div>
      {!canSave && <p className="mt-2 text-xs text-[#647067]">ต้องคำนวณผลที่ยังเป็นปัจจุบันก่อน จึงจะบันทึกได้</p>}
    </section>
  );
}
