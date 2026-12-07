"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useAppLocale, type AppLocale } from "../../../lib/app-locale";

export type HomeHeroLocale = AppLocale;

export interface HomeHeroDictionary {
  nav: {
    primaryAria: string;
    langSwitchAria: string;
    menuToggleAria: string;
    mobileDrawerAria: string;
    overview: string;
    lab: string;
    products: string;
    reports: string;
    pauseMotion: string;
    resumeMotion: string;
  };
  hero: {
    title: string;
    lead: string;
    ctaPrimary: string;
    ctaSecondary: string;
    pauseAmbient: string;
    playAmbient: string;
    syntheticNote: string;
    showcaseHeading: string;
    showcaseSubheading: string;
  };
}

const DICTIONARIES: Record<HomeHeroLocale, HomeHeroDictionary> = {
  th: {
    nav: {
      primaryAria: "เมนูหลัก",
      langSwitchAria: "สลับภาษา",
      menuToggleAria: "เปิดหรือปิดเมนูนำทาง",
      mobileDrawerAria: "เมนูนำทางบนมือถือ",
      overview: "ภาพรวม",
      lab: "วิเคราะห์",
      products: "คลังสินค้า",
      reports: "รายงาน",
      pauseMotion: "ลดการเคลื่อนไหว",
      resumeMotion: "เปิดการเคลื่อนไหว",
    },
    hero: {
      title: "ลองทางราคา ก่อนลงมือจริง",
      lead: "จำลองราคา ต้นทุน และกำไรขั้นต้นด้วยคณิตศาสตร์ที่ตรวจสอบได้ สำหรับการตัดสินใจธุรกิจค้าปลีก",
      ctaPrimary: "ทดลองสถานการณ์",
      ctaSecondary: "เปิด Decision Lab",
      pauseAmbient: "พักแสงเคลื่อนไหว",
      playAmbient: "เล่นแสงเคลื่อนไหว",
      syntheticNote: "ตัวอย่างสินค้าแฟชั่นสังเคราะห์ · ไม่ใช่การพยากรณ์ยอดขาย",
      showcaseHeading: "ทดลองคำนวณ 5 โหมดจริง",
      showcaseSubheading: "เรียกใช้เครื่องคำนวณจริงผ่าน API เดียวกับ Decision Lab · ไม่บันทึกข้อมูลลงฐานข้อมูล",
    },
  },
  en: {
    nav: {
      primaryAria: "Primary navigation",
      langSwitchAria: "Language switch",
      menuToggleAria: "Toggle navigation menu",
      mobileDrawerAria: "Mobile navigation",
      overview: "Overview",
      lab: "Decision Lab",
      products: "Products",
      reports: "Reports",
      pauseMotion: "Reduce motion",
      resumeMotion: "Enable motion",
    },
    hero: {
      title: "Model pricing before you commit",
      lead: "Evaluate price, unit cost, and gross profit with deterministic retail math before changing a tag.",
      ctaPrimary: "Try a decision scenario",
      ctaSecondary: "Open Decision Lab",
      pauseAmbient: "Pause ambient light",
      playAmbient: "Play ambient light",
      syntheticNote: "Synthetic apparel context · Deterministic math, not a sales forecast",
      showcaseHeading: "Try all 5 live evaluation modes",
      showcaseSubheading: "Runs the actual Decision Lab calculation API · Zero database writes",
    },
  },
};

interface HomeHeroLocaleContextValue {
  locale: HomeHeroLocale;
  setLocale: (next: HomeHeroLocale) => void;
  t: HomeHeroDictionary;
}

const HomeHeroLocaleContext = createContext<HomeHeroLocaleContextValue | null>(null);

export function HomeHeroLocaleProvider({ children }: { children: ReactNode }) {
  const { locale, setLocale } = useAppLocale();

  const value = useMemo<HomeHeroLocaleContextValue>(
    () => ({
      locale,
      setLocale,
      t: DICTIONARIES[locale],
    }),
    [locale, setLocale],
  );

  return <HomeHeroLocaleContext.Provider value={value}>{children}</HomeHeroLocaleContext.Provider>;
}

export function useHomeHeroLocale(): HomeHeroLocaleContextValue {
  const ctx = useContext(HomeHeroLocaleContext);
  if (!ctx) {
    throw new Error("useHomeHeroLocale must be used within HomeHeroLocaleProvider");
  }
  return ctx;
}
