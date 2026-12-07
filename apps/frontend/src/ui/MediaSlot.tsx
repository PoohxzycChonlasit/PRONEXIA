"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAppLocale } from "../lib/app-locale";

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
  focalPoint?: string;
  autoPlay?: boolean;
  alt?: string;
  hidePlaceholderChrome?: boolean;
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
  focalPoint = "center",
  autoPlay = false,
  alt = "",
  hidePlaceholderChrome = false,
  className = "",
  children,
}: MediaSlotProps) {
  const { isTh } = useAppLocale();
  const [failedVideoSrc, setFailedVideoSrc] = useState<string | null>(null);
  const [failedImageSrc, setFailedImageSrc] = useState<string | null>(null);
  const [failedPosterSrc, setFailedPosterSrc] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const pausedByUserRef = useRef(!autoPlay);
  const isVisibleRef = useRef(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const showVideo = Boolean(videoSrc) && failedVideoSrc !== videoSrc;
  const fallbackPosterSrc = !showVideo && posterSrc && failedPosterSrc !== posterSrc ? posterSrc : undefined;
  const effectiveImageSrc = imageSrc && failedImageSrc !== imageSrc ? imageSrc : fallbackPosterSrc;
  const showImage = !showVideo && Boolean(effectiveImageSrc);
  const hasActiveMedia = showVideo || showImage;
  const fitClass = fit === "contain" ? "object-contain" : "object-cover";

  useEffect(() => {
    const video = videoRef.current;
    if (!showVideo || !video) return;

    const mediaQuery =
      typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    const syncPlayback = () => {
      const reducedMotion = Boolean(mediaQuery?.matches);
      const hidden = typeof document !== "undefined" && document.hidden;
      if (reducedMotion || hidden || !isVisibleRef.current || pausedByUserRef.current || !autoPlay) {
        video.pause();
      } else {
        void video.play().catch(() => {});
      }
    };

    const handleVisibility = () => syncPlayback();
    const handleMotionChange = () => syncPlayback();

    syncPlayback();
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibility);
    }
    mediaQuery?.addEventListener("change", handleMotionChange);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => {
          isVisibleRef.current = Boolean(entry?.isIntersecting);
          syncPlayback();
        },
        { threshold: 0.15 },
      );
      observer.observe(video);
    }

    return () => {
      observer?.disconnect();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibility);
      }
      mediaQuery?.removeEventListener("change", handleMotionChange);
      video.pause();
    };
  }, [showVideo, autoPlay]);

  const toneClass = hasActiveMedia
    ? "border-[var(--px-border)] bg-[var(--px-canvas)] text-[var(--px-text)]"
    : tone === "dark"
      ? "border-dashed border-[var(--px-border-strong)] bg-[var(--px-surface)]/90 text-[var(--px-text)]"
      : tone === "transparent"
        ? "border-dashed border-[var(--px-active-border)] bg-[var(--px-surface)]/55 text-[var(--px-ink)] backdrop-blur-[2px]"
        : "border-dashed border-[var(--px-border-strong)] bg-[var(--px-surface-raised)]/80 text-[var(--px-text)]";

  return (
    <div
      data-media-slot="true"
      data-media-state={showVideo ? "video" : showImage ? "image" : "placeholder"}
      data-asset-id={assetId}
      data-media-label={label}
      aria-hidden={children || alt || showVideo ? undefined : true}
      className={`relative overflow-hidden rounded-[var(--px-radius-panel)] border ${toneClass} ${className}`}
    >
      {showVideo ? (
        <>
          <video
            ref={videoRef}
            src={videoSrc}
            poster={posterSrc}
            muted
            loop
            playsInline
            preload="metadata"
            style={{ objectPosition: focalPoint }}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onError={() => setFailedVideoSrc(videoSrc ?? null)}
            className={`absolute inset-0 h-full w-full ${fitClass}`}
          />
          <button
            type="button"
            aria-label={isPlaying ? (isTh ? "หยุดวิดีโอชั่วคราว" : "Pause video") : (isTh ? "เล่นวิดีโอ" : "Play video")}
            onClick={() => {
              const video = videoRef.current;
              if (!video) return;
              if (video.paused) {
                pausedByUserRef.current = false;
                void video.play().catch(() => {});
              } else {
                pausedByUserRef.current = true;
                video.pause();
              }
            }}
            className="absolute bottom-3 right-3 z-20 rounded-md border border-[var(--px-border-strong)] bg-[var(--px-graphite)]/85 px-2.5 py-1 text-[11px] font-medium text-[var(--px-on-graphite)] hover:bg-[var(--px-graphite)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]"
          >
            {isPlaying ? "Pause" : "Play"}
          </button>
          {children ? <div className="relative z-10 h-full w-full">{children}</div> : null}
        </>
      ) : showImage ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={effectiveImageSrc}
            alt={alt}
            loading="lazy"
            decoding="async"
            style={{ objectPosition: focalPoint }}
            onError={() => {
              if (effectiveImageSrc === imageSrc) setFailedImageSrc(imageSrc ?? null);
              if (effectiveImageSrc === posterSrc) setFailedPosterSrc(posterSrc ?? null);
            }}
            className={`absolute inset-0 h-full w-full ${fitClass}`}
          />
          {children ? <div className="relative z-10 h-full w-full">{children}</div> : null}
        </>
      ) : hidePlaceholderChrome ? (
        children ? <div className="relative z-10 h-full w-full">{children}</div> : null
      ) : (
        <>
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
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono opacity-80">
              <span>{ratioLabel}</span>
              {layerLabel ? <span>{layerLabel}</span> : null}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
