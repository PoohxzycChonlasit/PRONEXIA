import { HOME_DEMO_SNAPSHOT } from "../model/home-demo";
import { getHomeProofView } from "../model/home-presentation";
import { HomeFinancialProof } from "./home-financial-proof";
import { HomeHeader } from "./home-header";
import { HomeHero } from "./home-hero";
import { HomeHeroLocaleProvider } from "./home-hero-locale";
import { HomeIntelligenceGrid } from "./home-intelligence-grid";
import { HomeMotionProvider } from "./home-motion-context";
import { HomeWorkflowSection } from "./home-workflow-section";

export function HomePage() {
  const proof = getHomeProofView(HOME_DEMO_SNAPSHOT);

  return (
    <HomeMotionProvider>
      <HomeHeroLocaleProvider>
        <div data-testid="home-world" className="home-world min-h-screen bg-[var(--px-canvas)] text-[var(--px-ink)]">
          <a
            href="#home-main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-[var(--px-brand-green)] focus:px-4 focus:py-3 focus:font-semibold focus:text-[var(--px-on-action)]"
          >
            ข้ามไปยังเนื้อหาหลัก
          </a>

          <HomeHeader />

          <main id="home-main" className="min-w-0">
            <HomeHero />
            <HomeIntelligenceGrid />
            <HomeFinancialProof proof={proof} />
            <HomeWorkflowSection />
          </main>
        </div>
      </HomeHeroLocaleProvider>
    </HomeMotionProvider>
  );
}
