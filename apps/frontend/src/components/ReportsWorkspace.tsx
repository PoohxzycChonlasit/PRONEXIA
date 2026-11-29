"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ExperimentRecordSchema,
  ExperimentSummarySchema,
  HistoryResponseSchema,
  type ExperimentSummary,
  type HistoryResponse,
} from "@pronexia/contracts";

const MODE_LABELS = { ANALYSIS: "วิเคราะห์การเงิน", COMPARISON: "เปรียบเทียบทางเลือก", FEASIBILITY: "ประเมินเป้าหมาย" };
const dateFormat = new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Bangkok" });

export function ReportsWorkspace() {
  const [items, setItems] = useState<ExperimentSummary[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExperimentSummary | null>(null);
  const [deletePending, setDeletePending] = useState(false);
  const [deleteMessage, setDeleteMessage] = useState<string | null>(null);
  const [deleteUnknown, setDeleteUnknown] = useState(false);
  const [deleteOutcome, setDeleteOutcome] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const listTitleRef = useRef<HTMLHeadingElement>(null);
  const activeLoadRef = useRef<AbortController | null>(null);
  const loadRevisionRef = useRef(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (deleteTarget && !dialog.open) dialog.showModal();
    if (!deleteTarget && dialog.open) dialog.close();
  }, [deleteTarget]);

  const loadPage = useCallback(async (cursor?: string, append = false) => {
    activeLoadRef.current?.abort();
    const controller = new AbortController();
    activeLoadRef.current = controller;
    const revision = ++loadRevisionRef.current;
    if (append) setLoadingMore(true); else setLoading(true);
    setError(null);
    try {
      const query = new URLSearchParams({ limit: "20" });
      if (cursor) query.set("cursor", cursor);
      const response = await fetch(`/api/v1/experiments?${query}`, { cache: "no-store", signal: controller.signal });
      if (!response.ok) throw new Error(response.status === 404 ? "ระบบยังไม่เปิดบริการประวัติรายงาน" : `โหลดรายงานไม่สำเร็จ (HTTP ${response.status})`);
      const page: HistoryResponse = HistoryResponseSchema.parse(await response.json());
      const summaries: ExperimentSummary[] = page.items.map((item) => ExperimentSummarySchema.parse(item));
      if (revision !== loadRevisionRef.current) return;
      setItems((current) => append ? [...current, ...summaries.filter((next) => !current.some((item) => item.id === next.id))] : summaries);
      setNextCursor(page.nextCursor);
    } catch (cause) {
      if (controller.signal.aborted || revision !== loadRevisionRef.current) return;
      setError(cause instanceof Error ? cause.message : "เชื่อมต่อรายงานไม่ได้");
      if (!append) setItems([]);
    } finally {
      if (revision === loadRevisionRef.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    let disposed = false;
    queueMicrotask(() => { if (!disposed) void loadPage(); });
    return () => { disposed = true; loadRevisionRef.current += 1; activeLoadRef.current?.abort(); };
  }, [loadPage]);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeletePending(true);
    setDeleteMessage(null);
    setDeleteUnknown(false);
    try {
      const response = await fetch(`/api/v1/experiments/${encodeURIComponent(deleteTarget.id)}`, { method: "DELETE", cache: "no-store" });
      if (response.status === 204) {
        setItems((current) => current.filter((item) => item.id !== deleteTarget.id));
        setDeleteOutcome("ลบรายงานที่เลือกแล้ว");
        setDeleteTarget(null);
        requestAnimationFrame(() => listTitleRef.current?.focus());
        return;
      }
      if (response.status >= 500 || response.status === 408) { setDeleteUnknown(true); setDeleteMessage("ยังยืนยันผลการลบไม่ได้ โปรดตรวจสอบสถานะก่อนลองอีกครั้ง"); }
      else setDeleteMessage(`ลบรายงานไม่สำเร็จ (HTTP ${response.status}) รายงานยังแสดงอยู่ในรายการ`);
    } catch {
      setDeleteUnknown(true);
      setDeleteMessage("การเชื่อมต่อขาดหาย จึงยังยืนยันผลการลบไม่ได้ โปรดตรวจสอบสถานะก่อนลองอีกครั้ง");
    } finally {
      setDeletePending(false);
    }
  }

  async function verifyDeleteOutcome() {
    if (!deleteTarget) return;
    setDeletePending(true);
    try {
      const response = await fetch(`/api/v1/experiments/${encodeURIComponent(deleteTarget.id)}`, { cache: "no-store" });
      if (response.status === 404) {
        setItems((current) => current.filter((item) => item.id !== deleteTarget.id));
        setDeleteOutcome("ยืนยันแล้วว่ารายงานนี้ไม่อยู่ในระบบ");
        setDeleteTarget(null);
        requestAnimationFrame(() => listTitleRef.current?.focus());
        return;
      }
      if (!response.ok) throw new Error(`ตรวจสอบสถานะไม่ได้ (HTTP ${response.status})`);
      const parsed = ExperimentRecordSchema.safeParse(await response.json());
      if (!parsed.success || parsed.data.id !== deleteTarget.id) throw new Error("คำตอบที่ตรวจสอบไม่ตรงกับรายงานนี้");
      setDeleteMessage("รายงานยังอยู่ในระบบ หากต้องการลบ โปรดยืนยันคำขอลบอีกครั้ง");
    } catch (cause) {
      setDeleteMessage(cause instanceof Error ? cause.message : "ยังตรวจสอบสถานะไม่ได้");
    } finally {
      setDeletePending(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--px-graphite)]">รายงาน</h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-[#58635A]">ดูผลที่บันทึกไว้อย่างชัดเจน รายงานเดิมแสดงข้อมูลและผล ณ เวลาที่บันทึก</p>
        </div>
        <Link href="/" className="rounded-md bg-[var(--px-forest)] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D492F]">เริ่มวิเคราะห์</Link>
      </div>

      <section className="overflow-hidden rounded-xl border border-[#D7DCD4] bg-white" aria-labelledby="reports-list-title">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E8E2] px-4 py-4 sm:px-5">
          <div><h2 ref={listTitleRef} id="reports-list-title" tabIndex={-1} className="font-semibold">ประวัติการวิเคราะห์</h2><p className="mt-1 text-xs text-[#647067]">แสดงหน้าละไม่เกิน 20 รายการ</p></div>
          <button type="button" onClick={() => void loadPage()} disabled={loading} className="rounded-md border border-[#BFC7BE] px-3 py-2 text-sm font-medium hover:bg-[#F3F5F1] disabled:opacity-50">โหลดใหม่</button>
        </div>
        {loading ? <p role="status" className="px-5 py-10 text-center text-sm text-[#647067]">กำลังโหลดรายงาน…</p> : error ? <div className="px-5 py-8"><p role="alert" className="text-sm text-[var(--px-negative)]">{error}</p><button type="button" onClick={() => void loadPage()} className="mt-3 rounded-md border border-[#BFC7BE] px-3 py-2 text-sm">ลองอีกครั้ง</button></div> : items.length === 0 ? <div className="px-5 py-12 text-center"><p className="font-medium">ยังไม่มีรายงานที่บันทึกไว้</p><p className="mt-1 text-sm text-[#647067]">ประเมินผลใน Decision Lab แล้วเลือก “บันทึกรายงาน” เพื่อเก็บผลไว้</p></div> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-[#F7F8F5] text-xs text-[#58635A]"><tr><th scope="col" className="px-5 py-3 font-medium">ชื่อรายงาน</th><th scope="col" className="px-3 py-3 font-medium">ประเภท</th><th scope="col" className="px-3 py-3 font-medium">บันทึกเมื่อ</th><th scope="col" className="px-3 py-3 font-medium">เวอร์ชัน</th><th scope="col" className="px-5 py-3 text-right font-medium">การทำงาน</th></tr></thead>
                <tbody className="divide-y divide-[#EEF0EC]">
                  {items.map((item) => <tr key={item.id} className="align-middle hover:bg-[#FAFBF9]"><th scope="row" className="px-5 py-4 font-medium"><Link href={`/reports/${item.id}`} className="text-[var(--px-forest)] underline-offset-2 hover:underline">{item.title || "รายงานไม่มีชื่อ"}</Link></th><td className="px-3 py-4 text-[#465148]">{MODE_LABELS[item.analysisType]}</td><td className="px-3 py-4 text-[#465148]">{dateFormat.format(new Date(item.createdAt))}</td><td className="px-3 py-4 text-xs text-[#647067]">{item.modelVersion} / schema {item.schemaVersion}</td><td className="px-5 py-4 text-right"><button type="button" onClick={() => { setDeleteOutcome(null); setDeleteMessage(null); setDeleteTarget(item); }} className="rounded-md px-3 py-2 text-sm font-medium text-[var(--px-negative)] hover:bg-red-50">ลบ</button></td></tr>)}
                </tbody>
              </table>
            </div>
            {nextCursor && <div className="border-t border-[#E5E8E2] p-4 text-center"><button type="button" disabled={loadingMore} onClick={() => void loadPage(nextCursor, true)} className="rounded-md border border-[#BFC7BE] px-4 py-2 text-sm font-medium hover:bg-[#F3F5F1] disabled:opacity-50">{loadingMore ? "กำลังโหลด…" : "โหลดรายงานเพิ่มเติม"}</button></div>}
          </>
        )}
      </section>
      {deleteOutcome && <p role="status" className="mt-3 text-sm text-[#275B3C]">{deleteOutcome}</p>}

      <dialog ref={dialogRef} onCancel={(event) => { event.preventDefault(); if (!deletePending) setDeleteTarget(null); }} className="fixed inset-0 m-auto w-[min(92vw,28rem)] rounded-xl border border-[#C9D0C8] bg-white p-0 text-[var(--px-graphite)] shadow-xl backdrop:bg-[#171D19]/45" aria-labelledby="delete-report-title">
        {deleteTarget && <div className="p-5"><h2 id="delete-report-title" className="text-lg font-semibold">ลบรายงานนี้หรือไม่</h2><p className="mt-2 text-sm leading-6 text-[#58635A]">รายงาน “{deleteTarget.title || "รายงานไม่มีชื่อ"}” จะถูกลบถาวร การยืนยันนี้จะส่งคำขอลบเฉพาะรายงานนี้</p>{deleteMessage && <p role="alert" className="mt-3 text-sm text-[var(--px-negative)]">{deleteMessage}</p>}<div className="mt-5 flex flex-wrap justify-end gap-2"><button type="button" disabled={deletePending} onClick={() => setDeleteTarget(null)} className="rounded-md border border-[#BFC7BE] px-3 py-2 text-sm">ยกเลิก</button>{deleteUnknown && <button type="button" disabled={deletePending} onClick={() => void verifyDeleteOutcome()} className="rounded-md border border-[#BFC7BE] px-3 py-2 text-sm">ตรวจสอบสถานะ</button>}<button type="button" disabled={deletePending} onClick={() => void confirmDelete()} className="rounded-md bg-[var(--px-negative)] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{deletePending ? "กำลังยืนยัน…" : "ยืนยันลบ"}</button></div></div>}
      </dialog>
    </main>
  );
}
