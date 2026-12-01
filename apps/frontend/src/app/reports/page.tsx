import Link from "next/link";
import { PageHeader } from "../../ui";
import { ReportsWorkspace } from "../../components/ReportsWorkspace";

export default function ReportsPage() {
  return (
    <main className="mx-auto w-full max-w-[var(--px-content-wide)] px-4 pt-6 sm:px-6 lg:px-8">
      <PageHeader
        title="รายงานที่บันทึกไว้ (Reports)"
        description="เปิดดูผลวิเคราะห์ย้อนหลัง นำแบบร่างกลับมาใช้ใหม่ หรือลบรายงานที่ไม่ต้องการ"
        actions={
          <Link
            href="/decision-lab"
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--px-forest)] px-4 py-2 text-sm font-semibold text-[var(--px-on-forest)] transition-colors hover:bg-[var(--px-forest-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]"
          >
            ไปที่พื้นที่วิเคราะห์
          </Link>
        }
      />
      <ReportsWorkspace />
    </main>
  );
}
