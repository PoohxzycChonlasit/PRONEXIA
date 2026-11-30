import type { HomeProofRow } from "../model/home-presentation";

type HomeProofTableProps = { rows: readonly HomeProofRow[] };

export function HomeProofTable({ rows }: HomeProofTableProps) {
  return (
    <details className="border-y border-white/15 py-4">
      <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-sm font-semibold text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
        ดูตัวเลขครบทุกแถว
        <span aria-hidden="true" className="text-[var(--px-citron)]">＋</span>
      </summary>
      <p className="mt-2 text-xs leading-5 text-[var(--px-muted)]">ตารางนี้เป็นผลสังเคราะห์ตามกรณีที่ระบุ เลื่อนแนวนอนเพื่อดูคอลัมน์ทั้งหมดบนหน้าจอขนาดเล็ก</p>
      <div
        role="region"
        aria-label="ตารางผลทางการเงินของกรณีฐานกับโปรโมชัน"
        tabIndex={0}
        className="proof-table-scroll mt-3 overflow-x-auto rounded-md border border-white/15 focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
      >
        <table className="w-full min-w-[700px] border-collapse text-left text-sm">
          <caption className="sr-only">ผลการเงินของกรณีฐานและกรณีโปรโมชัน พร้อมผลต่าง</caption>
          <thead className="bg-white/5 text-xs text-[var(--px-muted)]">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium sm:px-5">ตัวชี้วัด</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">ฐาน</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">โปรโมชัน</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">ผลต่าง</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-t border-white/10">
                <th scope="row" className="px-4 py-3 text-left font-medium text-[var(--px-text)] sm:px-5">{row.label}</th>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-[var(--px-ink)]">{row.baseline}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-[var(--px-ink)]">{row.promotion}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-[var(--px-ink)]">{row.delta}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
