import { HOME_DEMO_SNAPSHOT } from "../model/home-demo";
import { getHomeProofView } from "../model/home-presentation";
import { HomeCapabilities } from "./home-capabilities";
import { HomeHeader } from "./home-header";
import { HomeHero } from "./home-hero";
import { HomeProofTable } from "./home-proof-table";
import { HomeReportsStory } from "./home-reports-story";

export function HomePage() {
  const proof = getHomeProofView(HOME_DEMO_SNAPSHOT);

  return (
    <main id="home-main" className="home-world min-h-screen bg-[var(--px-graphite)] text-[var(--px-ink)]">
      <a
        href="#home-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-[var(--px-citron)] focus:px-4 focus:py-3 focus:font-semibold focus:text-[var(--px-graphite)]"
      >
        ข้ามไปยังเนื้อหาหลัก
      </a>

      <div className="mx-auto w-full max-w-[90rem] px-4 sm:px-6 lg:px-10">
        <HomeHeader />
        <div id="home-content" className="min-w-0">
          <HomeHero proof={proof.map} />
          <HomeCapabilities />
          <HomeReportsStory />
          <HomeProofTable rows={proof.rows} />

          <footer className="flex flex-wrap items-start justify-between gap-3 py-6 text-xs leading-5 text-[var(--px-muted)]">
            <p>PRONEXIA · พื้นที่ตัดสินใจสำหรับธุรกิจค้าปลีก</p>
            <p className="max-w-xl">กำไรขั้นต้นไม่รวมค่าใช้จ่ายดำเนินงาน ภาษี หรือกระแสเงินสด จำนวนขายเป็นสมมติฐาน ไม่ใช่การพยากรณ์</p>
          </footer>
        </div>
      </div>
    </main>
  );
}
