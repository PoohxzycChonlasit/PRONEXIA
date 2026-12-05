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
import { DsButton, DsNotice } from "./ds/primitives";
import { ReportDetail } from "./ReportDetail";
import { DsSkeleton } from "../ui";

const MODE_LABELS = { ANALYSIS: "วิเคราะห์การเงิน", COMPARISON: "เปรียบเทียบทางเลือก", FEASIBILITY: "ประเมินเป้าหมาย", INVERSE_PRICING: "หาราคาตามเป้ากำไร", SENSITIVITY: "วิเคราะห์ความอ่อนไหว" };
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
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [isDesktopMasterDetail, setIsDesktopMasterDetail] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1280px)");
    const update = () => setIsDesktopMasterDetail(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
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
    <div className="min-h-[calc(100vh-12rem)] bg-[var(--px-canvas)] text-[var(--px-ink)]">

      <section className="w-full min-w-0 pb-4" aria-labelledby="reports-list-title">
        <div className="grid min-w-0 items-start gap-2.5 xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <div className="min-w-0 overflow-hidden rounded-lg border border-[var(--px-border)] bg-[var(--px-surface)] shadow-xs xl:sticky xl:top-2">
          <div className="flex min-w-0 items-center justify-between gap-2 border-b border-[var(--px-border)] px-3 py-2">
            <div className="min-w-0">
              <h2 ref={listTitleRef} id="reports-list-title" tabIndex={-1} className="text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">รายงานที่บันทึกไว้</h2>
              <p className="text-[11px] text-[var(--px-muted)]">เรียงจากล่าสุด · หน้าละไม่เกิน 20 รายการ</p>
            </div>
            <DsButton type="button" variant="secondary" size="sm" onClick={() => void loadPage()} disabled={loading} className="min-h-7 shrink-0 rounded px-2.5 text-xs">โหลดใหม่</DsButton>
          </div>

          {loading ? (
            <div data-testid="reports-loading" role="status" aria-busy="true" className="space-y-4 px-5 py-8" aria-label="กำลังโหลดรายงาน">
              <span className="sr-only">กำลังโหลดรายงาน…</span>
              <DsSkeleton className="h-5 w-2/3 motion-reduce:animate-none" />
              <DsSkeleton className="h-4 w-full motion-reduce:animate-none" />
              <DsSkeleton className="h-4 w-4/5 motion-reduce:animate-none" />
            </div>
          ) : error ? (
            <div className="px-5 py-8 sm:px-6">
              <DsNotice tone="danger" className="break-words">{error}</DsNotice>
              <DsButton type="button" variant="secondary" onClick={() => void loadPage()} className="mt-4 min-h-11 rounded-lg px-4">ลองอีกครั้ง</DsButton>
            </div>
          ) : items.length === 0 ? (
            <div className="px-5 py-10 sm:px-8 sm:py-14">
              <p className="text-sm font-semibold text-[var(--px-brand-text)]">รายงานจะปรากฏที่นี่หลังจากบันทึกผล</p>
              <h3 className="mt-2 text-xl font-semibold">ยังไม่มีรายงานที่บันทึกไว้</h3>
              <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--px-muted)]">คำนวณผลในหน้าวิเคราะห์ แล้วเลือก “บันทึกรายงาน” เพื่อเก็บข้อมูลและผล ณ เวลานั้น</p>
              <Link href="/decision-lab" className="mt-5 inline-flex min-h-11 items-center rounded-lg border border-[var(--px-action)] bg-[var(--px-action)] px-4 text-sm font-semibold text-[var(--px-on-action)] transition-colors hover:bg-[var(--px-brand-green-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">ไปที่หน้าวิเคราะห์</Link>
            </div>
          ) : (
            <>
              {/* Mobile readable report list (zero horizontal scroll) */}
              <ul className="divide-y divide-[var(--px-border)] md:hidden" aria-label="รายการรายงานที่บันทึกไว้">
                {items.map((item) => (
                  <li key={item.id} className="p-3 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <Link href={`/reports/${item.id}`} className="block break-words text-sm font-semibold text-[var(--px-brand-text)] underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
                          {item.title || "รายงานไม่มีชื่อ"}
                        </Link>
                        <p className="mt-0.5 text-[11px] font-medium text-[var(--px-ink)]">{MODE_LABELS[item.analysisType]}</p>
                        <p className="mt-0.5 text-[11px] tabular-nums text-[var(--px-muted)]">
                          {dateFormat.format(new Date(item.createdAt))} · v{item.modelVersion} (รูปแบบ {item.schemaVersion})
                        </p>
                      </div>
                      <DsButton type="button" variant="danger" size="sm" aria-label={`ลบรายงาน ${item.title || "รายงานไม่มีชื่อ"}`} onClick={() => { setDeleteOutcome(null); setDeleteMessage(null); setDeleteTarget(item); }} className="min-h-8 shrink-0 rounded-md px-2.5 text-xs">
                        ลบ
                      </DsButton>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Desktop compact table */}
              <div
                className="hidden min-w-0 overflow-x-auto md:block focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--px-focus)]"
                role="region"
                aria-label="ตารางรายงานที่บันทึกไว้ เลื่อนในแนวนอนเพื่อดูทุกคอลัมน์"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                    event.currentTarget.scrollLeft += event.key === "ArrowLeft" ? -48 : 48;
                    event.preventDefault();
                  }
                }}
              >
                <table className="w-full table-fixed text-left text-xs">
                  <caption className="sr-only">รายงานที่บันทึกไว้ เรียงจากใหม่ไปเก่า</caption>
                  <thead className="bg-[var(--px-canvas)] text-[11px] text-[var(--px-muted)]">
                    <tr>
                      <th scope="col" className="w-[44%] px-3 py-2 font-semibold xl:w-[54%]">ชื่อรายงาน</th>
                      <th scope="col" className="w-[22%] px-2.5 py-2 font-semibold xl:w-[30%]">ประเภท</th>
                      <th scope="col" className="w-[22%] px-2.5 py-2 font-semibold xl:hidden">บันทึกเมื่อ</th>
                      <th scope="col" className="w-[12%] px-2.5 py-2 text-right font-semibold xl:w-[16%]">การทำงาน</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--px-border)]">
                    {items.map((item) => {
                      const isSelected = (items.find((i) => i.id === selectedReportId) ?? items[0])?.id === item.id;
                      return (
                      <tr key={item.id} data-selected={isSelected ? "true" : "false"} className={`align-middle transition-colors ${isSelected ? "bg-[var(--px-active-surface)]" : "hover:bg-[var(--px-surface-raised)]"}`}>
                      <th scope="row" className="min-w-0 px-3 py-2.5 font-medium">
                        <div className="flex items-start gap-1.5">
                          <div className="min-w-0 flex-1">
                            <Link href={`/reports/${item.id}`} className="block break-words text-[13px] text-[var(--px-brand-text)] underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">{item.title || "รายงานไม่มีชื่อ"}</Link>
                            <span className="mt-0.5 block text-[11px] font-normal text-[var(--px-muted)] tabular-nums">
                              {dateFormat.format(new Date(item.createdAt))} · v{item.modelVersion}
                            </span>
                          </div>
                          <button
                            type="button"
                            aria-pressed={isSelected}
                            aria-label={`เลือกดูตัวอย่างรายงาน ${item.title || "รายงานไม่มีชื่อ"}`}
                            onClick={() => setSelectedReportId(item.id)}
                            className="ml-auto hidden shrink-0 rounded border border-[var(--px-border)] bg-[var(--px-surface-raised)] px-2 py-0.5 text-[11px] font-medium text-[var(--px-muted)] hover:text-[var(--px-ink)] xl:inline-flex focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]"
                          >
                            {isSelected ? "กำลังดู" : "ดูตัวอย่าง"}
                          </button>
                        </div>
                      </th>
                      <td className="break-words px-2.5 py-2.5 text-[var(--px-ink)]">{MODE_LABELS[item.analysisType]}</td>
                      <td className="break-words px-2.5 py-2.5 text-[11px] text-[var(--px-muted)] tabular-nums xl:hidden">{dateFormat.format(new Date(item.createdAt))}<br />v{item.modelVersion} · รูปแบบ {item.schemaVersion}</td>
                      <td className="px-2.5 py-2 text-right"><DsButton type="button" variant="danger" size="sm" aria-label={`ลบรายงาน ${item.title || "รายงานไม่มีชื่อ"}`} onClick={() => { setDeleteOutcome(null); setDeleteMessage(null); setDeleteTarget(item); }} className="min-h-8 rounded-md px-2 text-xs">ลบ</DsButton></td>
                    </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {nextCursor && <div className="border-t border-[var(--px-border)] p-4 text-center"><DsButton type="button" variant="secondary" disabled={loadingMore} aria-busy={loadingMore} onClick={() => void loadPage(nextCursor, true)} className="min-h-11 rounded-lg px-4">{loadingMore ? "กำลังโหลด…" : "โหลดรายงานเพิ่มเติม"}</DsButton></div>}
            </>
          )}
        </div>
        <section
          aria-label="รายละเอียดรายงานที่เลือก"
          data-testid="reports-inspector"
          data-selected-report-id={(items.find((i) => i.id === selectedReportId) ?? items[0])?.id ?? ""}
          className="hidden min-w-0 rounded-xl border border-[var(--px-border)] bg-[var(--px-surface)] p-4 xl:block"
        >
          {!isDesktopMasterDetail ? null : items.length === 0 ? (
            <p className="py-6 text-xs leading-5 text-[var(--px-muted)]">เลือกรายงานจากรายการเพื่อเปิดดูภาพบันทึกเดิม</p>
          ) : (
            (() => {
              const selected = items.find((i) => i.id === selectedReportId) ?? items[0]!;
              return <ReportDetail key={selected.id} reportId={selected.id} embedded />;
            })()
          )}
        </section>
        </div>
        {deleteOutcome && <DsNotice tone="success" className="mt-4 rounded-lg border px-4 py-3">{deleteOutcome}</DsNotice>}
      </section>

      <dialog ref={dialogRef} onCancel={(event) => { event.preventDefault(); if (!deletePending) setDeleteTarget(null); }} className="fixed inset-0 m-auto w-[min(92vw,28rem)] rounded-xl border border-[var(--px-border)] bg-[var(--px-surface)] p-0 text-[var(--px-ink)] shadow-2xl backdrop:bg-[var(--px-backdrop)]" aria-labelledby="delete-report-title">
        {deleteTarget && <div className="p-5 sm:p-6">
          <p className="text-sm font-semibold text-[var(--px-negative-text)]">ยืนยันการลบ</p>
          <h2 id="delete-report-title" className="mt-1 text-lg font-semibold">ลบรายงานนี้หรือไม่</h2>
          <p className="mt-2 break-words text-sm leading-6 text-[var(--px-muted)]">รายงาน “{deleteTarget.title || "รายงานไม่มีชื่อ"}” จะถูกลบถาวร การยืนยันนี้จะส่งคำขอลบเฉพาะรายงานนี้</p>
          {deleteMessage && <DsNotice tone="danger" className="mt-3">{deleteMessage}</DsNotice>}
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
            <DsButton type="button" variant="secondary" disabled={deletePending} onClick={() => setDeleteTarget(null)} className="min-h-11 rounded-lg px-4">ยกเลิก</DsButton>
            {deleteUnknown && <DsButton type="button" variant="secondary" disabled={deletePending} onClick={() => void verifyDeleteOutcome()} className="min-h-11 rounded-lg px-4">ตรวจสอบสถานะ</DsButton>}
            <DsButton type="button" variant="danger" disabled={deletePending} aria-busy={deletePending} onClick={() => void confirmDelete()} className="min-h-11 rounded-lg px-4">{deletePending ? "กำลังยืนยัน…" : "ยืนยันลบ"}</DsButton>
          </div>
        </div>}
      </dialog>
    </div>
  );
}
