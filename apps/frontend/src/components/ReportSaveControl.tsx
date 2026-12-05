"use client";

import Link from "next/link";
import { useState } from "react";
import { ApiErrorSchema, ExperimentRecordSchema, SaveRequestSchema, saveIntentMatchesRecord, type EvaluationEnvelope } from "@pronexia/contracts";
import { useDraftTransfer, type PendingSave } from "./DraftTransfer";
import { DsButton, DsInput, DsNotice } from "./ds/primitives";

export function ReportSaveControl({ envelope, canSave, idPrefix, onEvaluationMismatch }: {
  envelope: EvaluationEnvelope | null;
  canSave: boolean;
  idPrefix: string;
  onEvaluationMismatch?: (requestId: string) => void;
}) {
  const { pendingSave, setPendingSave, lastSaveOutcome, setLastSaveOutcome } = useDraftTransfer();
  const [title, setTitle] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  async function send(intent: (typeof SaveRequestSchema)["_output"]) {
    const active: PendingSave = { intent, status: "SAVING" };
    setValidationError(null);
    setPendingSave(active);
    setLastSaveOutcome(null);
    try {
      const response = await fetch("/api/v1/experiments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(intent),
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) {
        let errorPayload: unknown;
        try { errorPayload = await response.json(); } catch { /* An invalid response remains a confirmed generic failure or an unknown outcome. */ }
        const parsedError = ApiErrorSchema.safeParse(errorPayload);
        if (
          response.status === 409 &&
          parsedError.success &&
          parsedError.data.error.code === "REVIEWED_RESULT_MISMATCH" &&
          parsedError.data.error.requestId === intent.saveRequestId
        ) {
          setPendingSave(null);
          setLastSaveOutcome({
            status: "FAILED",
            sourceRequestId: intent.evaluation.requestId,
            message: "ผลที่แสดงไม่ตรงกับผลคำนวณจากระบบ กรุณาคำนวณใหม่ก่อนบันทึกรายงาน",
          });
          onEvaluationMismatch?.(intent.evaluation.requestId);
          return;
        }
        const message = response.status >= 500 || response.status === 408
          ? "ไม่ทราบว่าบันทึกสำเร็จหรือไม่ โปรดลองส่งคำขอเดิมอีกครั้ง"
          : `บันทึกไม่สำเร็จ (HTTP ${response.status})`;
        if (response.status >= 500 || response.status === 408) {
          setPendingSave({ intent, status: "UNKNOWN" });
          setLastSaveOutcome({ status: "UNKNOWN", sourceRequestId: intent.evaluation.requestId, message });
        } else {
          setPendingSave(null);
          setLastSaveOutcome({ status: "FAILED", sourceRequestId: intent.evaluation.requestId, message });
        }
        return;
      }
      const parsed = ExperimentRecordSchema.safeParse(await response.json());
      if (!parsed.success || !saveIntentMatchesRecord(intent, parsed.data)) {
        setPendingSave({ intent, status: "UNKNOWN" });
        setLastSaveOutcome({ status: "UNKNOWN", sourceRequestId: intent.evaluation.requestId, message: "ได้รับคำตอบที่ยืนยันรายงานไม่ได้ โปรดตรวจสอบใน Reports" });
        return;
      }
      setLastSaveOutcome({ status: "SAVED", sourceRequestId: intent.evaluation.requestId, recordId: parsed.data.id });
      setPendingSave(null);
    } catch {
      setPendingSave({ intent, status: "UNKNOWN" });
      setLastSaveOutcome({ status: "UNKNOWN", sourceRequestId: intent.evaluation.requestId, message: "การเชื่อมต่อขาดหาย จึงยังยืนยันผลบันทึกไม่ได้" });
    }
  }

  function saveCurrent() {
    if (!envelope || !canSave || pendingSave) return;
    const normalizedTitle = title.trim();
    if (normalizedTitle.length > 120) {
      setValidationError("ชื่อรายงานต้องไม่เกิน 120 ตัวอักษร");
      return;
    }
    setValidationError(null);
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
    <section className="mt-2.5 min-w-0 rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] p-3" aria-labelledby={`${idPrefix}-save-report-title`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h3 id={`${idPrefix}-save-report-title`} className="text-xs font-semibold text-[var(--px-ink)]">บันทึกผลการวิเคราะห์</h3>
        <p className="text-[11px] text-[var(--px-muted)]">บันทึกเมื่อคุณเลือกเท่านั้น · เก็บภาพข้อมูลและผล ณ เวลานั้น</p>
      </div>
      {pendingSave?.status === "SAVING" && <DsNotice className="mt-2" tone="neutral">กำลังบันทึกผลชุดที่เลือกไว้…</DsNotice>}
      {pendingSave?.status === "UNKNOWN" && <DsNotice className="mt-2 break-words" tone="warning" role="alert">{lastSaveOutcome?.status === "UNKNOWN" && lastSaveOutcome.sourceRequestId === pendingSave.intent.evaluation.requestId ? lastSaveOutcome.message : "ไม่ทราบว่าบันทึกสำเร็จหรือไม่ โปรดลองส่งคำขอเดิมอีกครั้ง"}{pendingSave.intent.evaluation.requestId !== activeRequestId ? " (คำขอจากผลชุดก่อนหน้า)" : ""}</DsNotice>}
      {validationError && <DsNotice className="mt-2 break-words" tone="danger">{validationError}</DsNotice>}
      {!pendingSave && lastSaveOutcome?.status === "FAILED" && <DsNotice className="mt-2 break-words" tone="danger">{lastSaveOutcome.message}{lastSaveOutcome.sourceRequestId !== activeRequestId ? " (ผลชุดก่อนหน้า)" : ""}</DsNotice>}
      {!pendingSave && lastSaveOutcome?.status === "SAVED" && <DsNotice className="mt-2 break-words" tone="success">บันทึกผลการวิเคราะห์แล้ว · <Link className="text-[var(--px-brand-text)] underline underline-offset-4 hover:text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]" href={`/reports/${lastSaveOutcome.recordId}`}>เปิดรายงาน</Link></DsNotice>}
      {!pendingSave && lastSaveOutcome?.status === "SAVED" && lastSaveOutcome.sourceRequestId !== activeRequestId && <p className="mt-1.5 text-xs text-[var(--px-muted)]">รายงานที่บันทึกเป็นผลชุดก่อนหน้า การแก้ไขปัจจุบันยังไม่ถูกบันทึก</p>}
      {pendingSave?.status === "UNKNOWN" && retryIntent && <DsButton type="button" variant="secondary" size="sm" onClick={() => void send(retryIntent)} className="mt-2 rounded px-3">ส่งคำขอบันทึกเดิมอีกครั้ง</DsButton>}
      <fieldset disabled={pendingSave?.status === "SAVING"} className="mt-2 flex min-w-0 flex-col gap-2 border-0 p-0 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <DsInput id={`${idPrefix}-report-title`} name={`${idPrefix}-report-title`} label={<>ชื่อรายงาน <span className="font-normal text-[var(--px-muted)]">(ไม่บังคับ)</span></>} type="text" autoComplete="off" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} placeholder="ตั้งชื่อรายงาน…" className="rounded bg-[var(--px-surface-raised)]" />
        </div>
        <DsButton type="button" variant="primary" size="md" disabled={!envelope || !canSave || requestPending} aria-busy={pendingSave?.status === "SAVING"} onClick={saveCurrent} className="w-full shrink-0 rounded px-3.5 sm:w-auto">
          {pendingSave?.status === "SAVING" && pendingSave.intent.evaluation.requestId === activeRequestId ? "กำลังบันทึก…" : "บันทึกรายงาน"}
        </DsButton>
      </fieldset>
      {!canSave && <p className="mt-1.5 text-[11px] text-[var(--px-muted)]">ต้องคำนวณผลที่ยังเป็นปัจจุบันก่อน จึงจะบันทึกได้</p>}
    </section>
  );
}
