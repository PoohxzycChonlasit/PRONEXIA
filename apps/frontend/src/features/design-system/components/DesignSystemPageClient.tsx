"use client";

import { useState } from "react";
import { DsBadge, type DsTone } from "../../../ui";
import { useAppLocale } from "../../../lib/app-locale";
import { ComponentsSection } from "./ComponentsSection";
import { FoundationsSection } from "./FoundationsSection";
import { VisualizationSection } from "./VisualizationSection";
import {
  ExtendedControlsSection,
  IconographySection,
  ImageVideoSection,
  InteractionStatesSection,
  LanguageAccessibilitySection,
  LayoutSection,
  LoadingSection,
  MaterialsSection,
  MotionSection,
  PerformanceUsageSection,
  ProductComponentsSection,
} from "./ExtendedDesignSystemSections";

type Readiness = "PRODUCTION" | "READY_FOR_REUSE" | "SPECIFIED";

const CATEGORIES = [
  { id: "01", title: "Design Foundations", th: "สี ตัวอักษร ระยะห่าง", en: "Colors, typography, spacing", status: "PRODUCTION" as Readiness },
  { id: "02", title: "Material System", th: "พื้นผิว กระจก เงา ไล่สี", en: "Surfaces, glass, shadows, gradients", status: "PRODUCTION" as Readiness },
  { id: "03", title: "Iconography", th: "ชุดไอคอน SVG มาตรฐาน", en: "Standard SVG icon set", status: "READY_FOR_REUSE" as Readiness },
  { id: "04", title: "UI Components", th: "ปุ่ม ฟอร์ม เมนู ไดอะล็อก", en: "Buttons, forms, menus, dialogs", status: "PRODUCTION" as Readiness },
  { id: "05", title: "Layout & Composition", th: "โครงสร้างหน้าและกริด", en: "Page structure and grids", status: "PRODUCTION" as Readiness },
  { id: "06", title: "Product Components", th: "สินค้า SKU ภาพแทนสินค้า", en: "Products, SKUs, thumbnails", status: "PRODUCTION" as Readiness },
  { id: "07", title: "Financial Components", th: "ตัวเลข กราฟ ตารางการเงิน", en: "Metrics, charts, financial tables", status: "PRODUCTION" as Readiness },
  { id: "08", title: "Interaction System", th: "สถานะโต้ตอบครบทุกรูปแบบ", en: "Complete interactive states", status: "PRODUCTION" as Readiness },
  { id: "09", title: "Motion & Creative Effects", th: "แอนิเมชันและพาร์ติเคิล", en: "Animations and particles", status: "PRODUCTION" as Readiness },
  { id: "10", title: "Loading & Rendering", th: "โครงร่าง สปินเนอร์ ว่างเปล่า", en: "Skeletons, spinners, empty states", status: "READY_FOR_REUSE" as Readiness },
  { id: "11", title: "Image System", th: "มาตรฐานภาพถ่ายและครอป", en: "Photography and cropping standards", status: "SPECIFIED" as Readiness },
  { id: "12", title: "Video System", th: "วิดีโอฮีโร่และโปสเตอร์", en: "Hero video and posters", status: "SPECIFIED" as Readiness },
  { id: "13", title: "Language & Accessibility", th: "ภาษาไทย คีย์บอร์ด คอนทราสต์", en: "Thai language, keyboard, contrast", status: "PRODUCTION" as Readiness },
  { id: "14", title: "Performance Standards", th: "งบประมาณและวงจรชีวิต", en: "Budgets and lifecycle", status: "PRODUCTION" as Readiness },
  { id: "15", title: "Usage & Engineering", th: "API และกฎการนำไปใช้", en: "APIs and usage rules", status: "PRODUCTION" as Readiness },
] as const;

type CategoryId = (typeof CATEGORIES)[number]["id"];

function statusTone(status: Readiness): DsTone {
  if (status === "PRODUCTION") return "profit";
  if (status === "READY_FOR_REUSE") return "revenue";
  return "neutral";
}

export function DesignSystemPageClient() {
  const [activeId, setActiveId] = useState<CategoryId>("01");
  const { isTh } = useAppLocale();
  const active = CATEGORIES.find((c) => c.id === activeId) ?? CATEGORIES[0];

  return (
    <div className="min-h-screen bg-[var(--px-canvas)] text-[var(--px-ink)]">
      <header className="border-b border-[var(--px-border)] bg-[var(--px-surface)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex size-9 items-center justify-center rounded-lg bg-[var(--px-active-fill)] text-xs font-bold text-[var(--px-on-active)]">
              PX
            </span>
            <div>
              <h1 className="text-base font-semibold tracking-tight">PRONEXIA · Design System Workbench</h1>
              <p className="text-xs text-[var(--px-muted)]">15 Categories · Website Light · Dark · System · Semantic Finance · Anuphan</p>
            </div>
          </div>
          <DsBadge tone={statusTone(active.status)}>{active.status}</DsBadge>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <nav aria-label={isTh ? "หมวดหมู่ระบบออกแบบ 15 หมวด" : "15 Design System categories"} className="min-w-0">
          <div className="flex gap-1.5 overflow-x-auto pb-2 lg:sticky lg:top-6 lg:flex-col lg:overflow-visible lg:pb-0">
            {CATEGORIES.map((cat) => {
              const selected = cat.id === activeId;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-current={selected ? "page" : undefined}
                  onClick={() => setActiveId(cat.id)}
                  className={`flex shrink-0 items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)] ${
                    selected
                      ? "bg-[var(--px-active-fill)] font-bold text-[var(--px-on-active)]"
                      : "border border-[var(--px-border)] bg-[var(--px-surface)] text-[var(--px-text)] hover:bg-[var(--px-surface-raised)] lg:border-transparent lg:bg-transparent"
                  }`}
                >
                  <span className="truncate">
                    <span className="mr-1.5 font-mono opacity-75">{cat.id}</span>
                    {cat.title}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        <main className="min-w-0 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--px-border)] pb-4">
            <div>
              <p className="font-mono text-xs text-[var(--px-active-text)]">CATEGORY {active.id} / 15</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-[var(--px-ink)]">{active.title}</h2>
              <p className="mt-1 text-sm text-[var(--px-muted)]">{isTh ? active.th : active.en}</p>
            </div>
            <DsBadge tone={statusTone(active.status)}>{active.status}</DsBadge>
          </div>

          {activeId === "01" && <FoundationsSection />}
          {activeId === "02" && <MaterialsSection />}
          {activeId === "03" && <IconographySection />}
          {activeId === "04" && (
            <div className="space-y-6">
              <ComponentsSection />
              <ExtendedControlsSection />
            </div>
          )}
          {activeId === "05" && <LayoutSection />}
          {activeId === "06" && <ProductComponentsSection />}
          {activeId === "07" && <VisualizationSection />}
          {activeId === "08" && <InteractionStatesSection />}
          {activeId === "09" && <MotionSection />}
          {activeId === "10" && <LoadingSection />}
          {activeId === "11" && <ImageVideoSection mode="image" />}
          {activeId === "12" && <ImageVideoSection mode="video" />}
          {activeId === "13" && <LanguageAccessibilitySection />}
          {activeId === "14" && <PerformanceUsageSection mode="performance" />}
          {activeId === "15" && <PerformanceUsageSection mode="usage" />}
        </main>
      </div>
    </div>
  );
}
