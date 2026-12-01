"use client";

import { useState, type ReactNode } from "react";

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
  imageSrc?: string;
  videoSrc?: string;
  posterSrc?: string;
  fit?: "cover" | "contain";
  alt?: string;
  className?: string;
  children?: ReactNode;
};

export function MediaSlot({
  assetId,
  label,
  ratioLabel,
  layerLabel,
  tone = "dark",
  imageSrc,
  videoSrc,
  posterSrc,
  fit = "cover",
  alt = "",
  className = "",
  children,
}: MediaSlotProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const activeSrc = videoSrc ?? imageSrc ?? null;
  const mediaFailed = Boolean(activeSrc) && failedSrc === activeSrc;
  const fitClass = fit === "contain" ? "object-contain" : "object-cover";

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
      aria-hidden={children || alt ? undefined : true}
      className={`relative overflow-hidden rounded-[var(--px-radius-panel)] border border-dashed ${toneClass} ${className}`}
    >
      {videoSrc && !mediaFailed ? (
        <video
          src={videoSrc}
          poster={posterSrc}
          muted
          loop
          playsInline
          preload="metadata"
          onError={() => setFailedSrc(videoSrc)}
          className={`absolute inset-0 h-full w-full ${fitClass}`}
        />
      ) : imageSrc && !mediaFailed ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={imageSrc}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(imageSrc)}
          className={`absolute inset-0 h-full w-full ${fitClass}`}
        />
      ) : null}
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
