import Link from "next/link";
import { HomeDecisionMap, type HomeDecisionCase } from "../components/HomeDecisionMap";
import { formatExactPercentagePoints, formatPercentagePoints } from "../lib/format";

const baseline: HomeDecisionCase = {
  id: "baseline",
  title: "กรณีฐาน",
  context: "ข้อมูลตั้งต้น · เสื้อยืดคอตตอน",
  price: "฿2,000",
  assumedQuantity: "100",
  revenue: "฿200,000",
  cogs: "฿130,000",
  grossProfit: "฿70,000",
  grossMargin: "35%",
  grossMarginRatio: "7/20",
  cogsWidth: "60.2%",
  grossProfitWidth: "32.4%",
};

const promotion: HomeDecisionCase = {
  id: "promotion",
  title: "กรณีโปรโมชัน",
  context: "กรณีสมมติ · เสื้อยืดคอตตอน",
  price: "฿1,800",
  assumedQuantity: "120",
  revenue: "฿216,000",
  cogs: "฿156,000",
  grossProfit: "฿60,000",
  grossMargin: "27.78%",
  grossMarginRatio: "5/18",
  cogsWidth: "72.2%",
  grossProfitWidth: "27.8%",
};

const marginDelta = { numerator: "-65", denominator: "9" };

const comparisonRows = [
  { label: "ราคาขายต่อชิ้น", baseline: "฿2,000", promotion: "฿1,800", delta: "−฿200 (−10%)" },
  { label: "ต้นทุนต่อชิ้น", baseline: "฿1,300", promotion: "฿1,300", delta: "฿0 (0%)" },
  { label: "จำนวนขาย (สมมติ)", baseline: "100 ชิ้น", promotion: "120 ชิ้น", delta: "+20 ชิ้น (+20%)" },
  { label: "รายรับ", baseline: "฿200,000", promotion: "฿216,000", delta: "+฿16,000 (+8%)" },
  { label: "ต้นทุนขาย", baseline: "฿130,000", promotion: "฿156,000", delta: "+฿26,000 (+20%)" },
  { label: "กำไรขั้นต้น", baseline: "฿70,000", promotion: "฿60,000", delta: "−฿10,000 (−1/7)" },
  {
    label: "อัตรากำไรขั้นต้น",
    baseline: "35% (7/20)",
    promotion: "27.78% (5/18)",
    delta: `${formatPercentagePoints(marginDelta)} · ${formatExactPercentagePoints(marginDelta)}`,
  },
] as const;

export default function HomePage() {
  return (
    <main id="home-main" className="home-world min-h-screen bg-[var(--px-graphite)] text-[var(--px-ink)]">
      <a
        href="#home-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-[var(--px-citron)] focus:px-4 focus:py-3 focus:font-semibold focus:text-[var(--px-graphite)]"
      >
        ข้ามไปยังเนื้อหาหลัก
      </a>

      <div className="mx-auto w-full max-w-[90rem] px-4 sm:px-6 lg:px-10">
        <header className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-white/15 py-3 sm:min-h-[4.5rem] sm:py-0">
          <Link href="/" aria-label="PRONEXIA หน้าแรก" aria-current="page" className="inline-flex min-h-11 items-center gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
            <span aria-hidden="true" className="grid size-8 place-items-center rounded-sm bg-[var(--px-citron)] font-bold text-[var(--px-graphite)]">P</span>
            <span className="font-bold tracking-[0.12em] text-[var(--px-citron)]">PRONEXIA</span>
          </Link>
          <nav className="flex items-center gap-1 sm:gap-3" aria-label="เมนูหลัก">
            <Link href="/" aria-current="page" className="min-h-11 rounded-md px-3 py-3 text-sm font-semibold text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">หน้าแรก</Link>
            <Link href="/decision-lab" aria-label="วิเคราะห์" className="min-h-11 rounded-md px-3 py-3 text-sm font-semibold text-[var(--px-text)] hover:bg-white/5 hover:text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">วิเคราะห์</Link>
            <Link href="/reports" aria-label="รายงาน" className="min-h-11 rounded-md px-3 py-3 text-sm font-semibold text-[var(--px-text)] hover:bg-white/5 hover:text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">รายงาน</Link>
          </nav>
          <span className="hidden rounded-full border border-white/20 px-3 py-1.5 text-xs text-[var(--px-muted)] sm:inline-flex">พื้นที่ทำงานในเครื่อง</span>
        </header>

        <div id="home-content" className="min-w-0">
          <section className="grid min-w-0 gap-8 py-10 sm:py-14 xl:grid-cols-[minmax(0,0.9fr)_minmax(30rem,1.1fr)] xl:items-center xl:gap-12 xl:py-20" aria-labelledby="home-title">
            <div className="min-w-0">
              <p className="home-eyebrow">RETAIL DECISIONS / THAILAND</p>
              <p className="mt-5 text-sm font-semibold text-[var(--px-citron)]">ตัวอย่างสังเคราะห์ · Fashion &amp; Apparel</p>
              <h1 id="home-title" className="home-display mt-3 max-w-3xl font-semibold tracking-tight text-[var(--px-ink)]">
                ลองทางราคา<br className="hidden sm:block" />ก่อนลงมือจริง
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-[var(--px-text)] sm:text-lg sm:leading-8">
                เปรียบเทียบผลต่อรายรับ กำไรขั้นต้น และเป้าหมาย จากตัวเลขที่คุณระบุ
              </p>
              <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--px-muted)]">
                จำนวนขายเป็นสมมติฐานของแต่ละกรณี ไม่ใช่ยอดขายคาดการณ์
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/decision-lab" className="inline-flex min-h-12 items-center justify-center rounded-lg bg-[var(--px-citron)] px-5 py-3 text-sm font-bold text-[var(--px-graphite)] transition-colors hover:bg-[var(--px-citron-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
                  ทดลองวิเคราะห์
                </Link>
                <Link href="/reports" className="inline-flex min-h-12 items-center justify-center rounded-lg border border-white/30 px-5 py-3 text-sm font-semibold text-[var(--px-ink)] transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
                  ดูรายงานที่บันทึก
                </Link>
              </div>
            </div>

            <div className="min-w-0 border-y border-white/20 bg-[linear-gradient(140deg,rgba(216,246,117,0.06),transparent_48%)] px-4 py-5 sm:px-6 sm:py-7 lg:px-7">
              <HomeDecisionMap
                baseline={baseline}
                promotion={promotion}
                delta={{ revenue: "+฿16,000", grossProfit: "−฿10,000", grossMarginPercentagePoints: marginDelta }}
              />
            </div>
          </section>

          <section id="capabilities" className="border-t border-white/15 py-10 sm:py-14" aria-labelledby="capabilities-title">
            <div className="grid gap-6 md:grid-cols-[minmax(12rem,0.65fr)_minmax(0,1.35fr)] md:gap-10">
              <div>
                <p className="home-eyebrow">02 / ตัดสินใจด้วยตัวเลข</p>
                <h2 id="capabilities-title" className="mt-3 max-w-sm text-2xl font-semibold tracking-tight text-[var(--px-ink)] sm:text-3xl">
                  จากคำถาม<br />สู่ภาพที่เปรียบเทียบได้
                </h2>
              </div>
              <ol className="grid gap-0 sm:grid-cols-3 sm:divide-x sm:divide-white/15">
                <li className="border-t border-white/15 py-4 sm:border-t-0 sm:px-5 sm:py-0 sm:first:pl-0">
                  <p className="font-mono text-xs text-[var(--px-citron)]">01 / วิเคราะห์</p>
                  <h3 className="mt-2 text-base font-semibold text-[var(--px-ink)]">เห็นเศรษฐศาสตร์ต่อชิ้น</h3>
                  <p className="mt-2 text-sm leading-6 text-[var(--px-muted)]">ตรวจรายรับ ต้นทุนขาย และกำไรขั้นต้นจากค่าที่ระบุ</p>
                </li>
                <li className="border-t border-white/15 py-4 sm:border-t-0 sm:px-5 sm:py-0">
                  <p className="font-mono text-xs text-[var(--px-citron)]">02 / เปรียบเทียบ</p>
                  <h3 className="mt-2 text-base font-semibold text-[var(--px-ink)]">ดูผลของอีกทางเลือก</h3>
                  <p className="mt-2 text-sm leading-6 text-[var(--px-muted)]">แยกการเปลี่ยนราคา จำนวนขาย และสต็อกให้ชัด</p>
                </li>
                <li className="border-t border-white/15 py-4 sm:border-t-0 sm:px-5 sm:py-0 sm:last:pr-0">
                  <p className="font-mono text-xs text-[var(--px-citron)]">03 / ทดสอบเป้าหมาย</p>
                  <h3 className="mt-2 text-base font-semibold text-[var(--px-ink)]">ตรวจช่วงที่เป็นไปได้</h3>
                  <p className="mt-2 text-sm leading-6 text-[var(--px-muted)]">พิจารณาเป้ากำไรภายใต้ข้อจำกัดที่ทราบ</p>
                </li>
              </ol>
            </div>
            <Link href="/decision-lab" className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--px-citron)] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
              เปิด Decision Lab <span aria-hidden="true">↗</span>
            </Link>
          </section>

          <section className="grid gap-6 border-t border-white/15 py-10 sm:py-14 md:grid-cols-[minmax(0,1fr)_minmax(16rem,0.65fr)] md:items-end md:gap-10" aria-labelledby="reports-story-title">
            <div>
              <p className="home-eyebrow">03 / ทบทวนภายหลัง</p>
              <h2 id="reports-story-title" className="mt-3 max-w-2xl text-2xl font-semibold tracking-tight text-[var(--px-ink)] sm:text-3xl">
                เก็บภาพการตัดสินใจไว้กลับมาดู
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--px-text)] sm:text-base">
                รายงานที่บันทึกเก็บข้อมูลตั้งต้นและผล ณ เวลานั้น คุณเปิดดูรายละเอียดหรือใช้ข้อมูลเดิมเริ่มร่างกรณีใหม่ได้
              </p>
            </div>
            <div className="flex flex-col items-start gap-4 border-l-2 border-[var(--px-citron)] pl-5">
              <p className="text-sm leading-6 text-[var(--px-muted)]">ทุกค่าเป็นข้อมูลสังเคราะห์ · ระบบคำนวณตามเงื่อนไขที่ระบุ · ไม่ใช่การพยากรณ์</p>
              <Link href="/reports" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--px-citron)] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
                เปิดรายงาน <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </section>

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
                  {comparisonRows.map((row) => (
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

          <footer className="flex flex-wrap items-start justify-between gap-3 py-6 text-xs leading-5 text-[var(--px-muted)]">
            <p>PRONEXIA · พื้นที่ตัดสินใจสำหรับธุรกิจค้าปลีก</p>
            <p className="max-w-xl">กำไรขั้นต้นไม่รวมค่าใช้จ่ายดำเนินงาน ภาษี หรือกระแสเงินสด จำนวนขายเป็นสมมติฐาน ไม่ใช่การพยากรณ์</p>
          </footer>
        </div>
      </div>
    </main>
  );
}
