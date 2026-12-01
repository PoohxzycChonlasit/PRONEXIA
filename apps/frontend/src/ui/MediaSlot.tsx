"use client";

import type { ReactNode } from "react";

export type MediaSlotLabel =
  | "HERO MOTION VIDEO"
  | "HERO IMAGE"
  | "BACKGROUND ARTWORK"
  | "FOREGROUND PRODUCT RENDER"
  | "RETAIL EDITORIAL IMAGE"
  | "PRODUCT MOCKUP"
  | "CONCEPTUAL ARTWORK"
  | "INTERACTIVE CANVAS"
  | "VIDEO POSTER";

export type MediaSlotProps = {
  assetId: string;
  label: MediaSlotLabel;
  ratioLabel: string;
  layerLabel?: string;
  tone?: "dark" | "light" | "transparent";
  className?: string;
  children?: ReactNode;
};

export function MediaSlot({
  assetId,
  label,
  ratioLabel,
  layerLabel,
  tone = "dark",
  className = "",
  children,
}: MediaSlotProps) {
  const toneClass =
    tone === "dark"
      ? "border-[var(--px-border-strong)] bg-[var(--px-surface)]/90 text-[var(--px-text)]"
      : tone === "transparent"
        ? "border-[var(--px-citron)]/35 bg-[var(--px-surface)]/55 text-[var(--px-ink)] backdrop-blur-[2px]"
        : "border-[var(--px-border-strong)] bg-[var(--px-surface-raised)]/80 text-[var(--px-text)]";

  return (
    <div
      data-media-slot="true"
      data-asset-id={assetId}
      data-media-label={label}
      aria-hidden={children ? undefined : true}
      className={`relative overflow-hidden rounded-[var(--px-radius-panel)] border border-dashed ${toneClass} ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            "repeating-linear-gradient(-45deg, currentColor 0, currentColor 1px, transparent 1px, transparent 14px)",
        }}
      />
      <div className="relative z-10 flex h-full w-full flex-col justify-between p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold tracking-wider">
          <span className="rounded bg-[var(--px-graphite)]/85 px-2 py-0.5 text-[var(--px-citron)]">
            {label}
          </span>
          <span className="font-mono opacity-80">{assetId}</span>
        </div>
        {children ? <div className="my-auto">{children}</div> : null}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono opacity-75">
          <span>{ratioLabel}</span>
          {layerLabel ? <span>{layerLabel}</span> : null}
        </div>
      </div>
    </div>
  );
}
