"use client";

import { useEffect, useRef } from "react";
import { HomeHeroShowcase } from "./home-hero-showcase";
import { useHomeHeroLocale } from "./home-hero-locale";

interface HomeHeroDemoDialogProps {
  open: boolean;
  showEvaluator: boolean;
  onOpenChange: (open: boolean) => void;
}

export function HomeHeroDemoDialog({
  open,
  showEvaluator,
  onOpenChange,
}: HomeHeroDemoDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { locale, t } = useHomeHeroLocale();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const closeLabel = locale === "th" ? "ปิดตัวอย่างการวิเคราะห์" : "Close analysis demo";

  return (
    <dialog
      ref={dialogRef}
      id="home-hero-demo-dialog"
      aria-labelledby="home-hero-demo-title"
      aria-describedby="home-hero-demo-description"
      aria-modal="true"
      onClose={() => onOpenChange(false)}
      onClick={(event) => {
        if (event.target === event.currentTarget) onOpenChange(false);
      }}
      className="fixed inset-0 m-auto max-h-[min(90dvh,48rem)] w-[calc(100%-1.5rem)] max-w-5xl overflow-y-auto rounded-2xl border border-black/10 bg-[#f7f9f8] p-0 text-[#151915] shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <div className="flex items-start justify-between gap-4 border-b border-black/10 bg-white/90 p-4 sm:p-5">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-[0.08em] text-[#466653]">
            {locale === "th" ? "ตัวอย่างการตัดสินใจ" : "Decision example"}
          </p>
          <h2
            id="home-hero-demo-title"
            className="mt-1 text-pretty text-lg font-semibold sm:text-xl"
          >
            {t.hero.showcaseHeading}
          </h2>
          <p id="home-hero-demo-description" className="mt-1 max-w-3xl text-sm text-[#56625a]">
            {t.hero.showcaseSubheading}
          </p>
        </div>
        <button
          type="button"
          aria-label={closeLabel}
          onClick={() => onOpenChange(false)}
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-black/15 bg-white px-3 text-sm font-semibold text-[#26352b] transition-colors hover:bg-[#eef2ed] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315c45]"
        >
          {locale === "th" ? "ปิด" : "Close"}
        </button>
      </div>
      {showEvaluator ? (
        <div className="p-3 sm:p-5">
          <HomeHeroShowcase onClose={() => onOpenChange(false)} />
        </div>
      ) : null}
    </dialog>
  );
}
