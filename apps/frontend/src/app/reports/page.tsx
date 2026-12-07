"use client";

import Link from "next/link";
import { PageHeader } from "../../ui";
import { ReportsWorkspace } from "../../components/ReportsWorkspace";
import { useAppLocale } from "../../lib/app-locale";

export default function ReportsPage() {
  const { isTh } = useAppLocale();
  return (
    <main className="mx-auto w-full max-w-[1680px] px-2.5 pt-2 sm:px-4">
      <PageHeader
        title={isTh ? "รายงานที่บันทึกไว้ (Reports)" : "Saved Reports"}
        description={
          isTh
            ? "เปิดดูผลวิเคราะห์ย้อนหลัง นำแบบร่างกลับมาใช้ใหม่ หรือลบรายงานที่ไม่ต้องการ"
            : "Inspect saved evaluation snapshots, reuse original inputs in a new draft, or delete reports."
        }
        actions={
          <Link
            href="/decision-lab"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[var(--px-action)] bg-[var(--px-action)] px-4 py-2 text-sm font-semibold text-[var(--px-on-action)] transition-colors hover:bg-[var(--px-brand-green-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]"
          >
            {isTh ? "ไปที่พื้นที่วิเคราะห์" : "Open Decision Lab"}
          </Link>
        }
      />
      <ReportsWorkspace />
    </main>
  );
}
