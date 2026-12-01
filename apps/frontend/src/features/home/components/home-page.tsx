import { HOME_DEMO_SNAPSHOT } from "../model/home-demo";
import { getHomeProofView } from "../model/home-presentation";
import { HomeCapabilities } from "./home-capabilities";
import { HomeDecisionMap } from "./home-decision-map";
import { HomeHeader } from "./home-header";
import { HomeHero } from "./home-hero";
import { HomeProofTable } from "./home-proof-table";
import { HomeReportsStory } from "./home-reports-story";
import { HeroTransitionCascade } from "./HeroTransitionCascade";
import { MediaSlot, ScrollReveal } from "../../../ui";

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

      <div className="relative w-full overflow-x-clip">
        <div className="pointer-events-none absolute inset-0 z-0 opacity-40">
          <MediaSlot
            assetId="HOME-HERO-BG"
            label="HERO MOTION VIDEO"
            ratioLabel="Full-Bleed Viewport · Poster Fallback on Mobile"
            layerLabel="z-0 Full-Bleed Background"
            tone="dark"
            className="h-full w-full rounded-none border-0"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,11,12,0.52)_0%,rgba(11,11,12,0.72)_75%,rgba(11,11,12,0.98)_100%)] xl:bg-[linear-gradient(90deg,rgba(11,11,12,0.82)_0%,rgba(11,11,12,0.44)_58%,rgba(11,11,12,0.68)_100%)]"
          />
        </div>

        <HomeHeader />
        <div id="home-content" className="min-w-0">
          <HomeHero />
        </div>
        <HeroTransitionCascade />
      </div>

      <div className="mx-auto w-full max-w-[90rem] px-4 sm:px-6 lg:px-10">
        <div className="min-w-0">
          <ScrollReveal>
            <section
              id="financial-proof"
              aria-labelledby="financial-proof-title"
              className="py-10 sm:py-14"
            >
              <div aria-hidden="true" className="px-section-fade-rule mb-8 w-full" />
              <div className="mb-6 max-w-2xl">
                <p className="home-eyebrow">01 / พิสูจน์ตัวเลขจริง</p>
                <h2 id="financial-proof-title" className="mt-3 text-2xl font-semibold tracking-tight text-[var(--px-ink)] sm:text-3xl">
                  เปรียบเทียบกรณีฐานกับโปรโมชันแบบเห็นโครงสร้าง
                </h2>
              </div>
              <div className="min-w-0 rounded-xl border border-white/15 bg-white/[0.02] px-4 py-5 sm:px-6 sm:py-7">
                <HomeDecisionMap {...proof.map} />
              </div>
            </section>
          </ScrollReveal>

          <ScrollReveal>
            <HomeCapabilities />
          </ScrollReveal>
          <ScrollReveal>
            <HomeReportsStory />
          </ScrollReveal>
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
