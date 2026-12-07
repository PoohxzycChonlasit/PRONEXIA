"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import Link from "next/link";
import { useHomeHeroLocale } from "./home-hero-locale";
import { HomeHeroShowcase } from "./home-hero-showcase";
import { useHomeMotion } from "./home-motion-context";
import { HOME_STUDIO_REFERENCE } from "../model/home-studio-data";
import { HomeFinancialValue } from "./home-financial-value";
import { HomeStudioComparisonVisual } from "./home-studio-comparison-visual";
import styles from "./home-hero.module.css";

const HERO_VIDEO_SRC = "/media/home/hero-refraction.mp4";
const HERO_POSTER_SRC = "/media/home/hero-refraction-poster.webp";

export function HomeHero() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const posterRef = useRef<HTMLImageElement | null>(null);
  const demoTriggerRef = useRef<HTMLButtonElement | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const [isOffscreen, setIsOffscreen] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [demoWasOpened, setDemoWasOpened] = useState(false);

  const { locale, t } = useHomeHeroLocale();
  const { effectiveReduced } = useHomeMotion();

  const ambientVisible = !effectiveReduced && !isOffscreen;
  const shouldPlayVideo = !videoFailed && !effectiveReduced && !isOffscreen && !manualPaused;
  const heroMediaState = !videoFailed ? "video" : !posterFailed ? "poster" : "css-fallback";

  const closeDemo = () => {
    setDemoOpen(false);
    demoTriggerRef.current?.focus();
  };

  const toggleDemo = () => {
    if (demoOpen) {
      closeDemo();
      return;
    }
    setDemoWasOpened(true);
    setDemoOpen(true);
  };

  const resetPointerLight = useCallback(() => {
    const el = sectionRef.current;
    if (!el) return;
    el.style.setProperty("--px-par-x", "0px");
    el.style.setProperty("--px-par-y", "0px");
    el.style.setProperty("--px-light-x", "68%");
    el.style.setProperty("--px-light-y", "18%");
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsOffscreen(!entries[0]?.isIntersecting);
      },
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (effectiveReduced || isOffscreen) {
      resetPointerLight();
    }
  }, [effectiveReduced, isOffscreen, resetPointerLight]);

  useEffect(() => {
    const img = posterRef.current;
    if (img && img.complete && img.naturalWidth === 0) {
      setPosterFailed(true);
    }
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || videoFailed) return;
    if (video.error) {
      setVideoPlaying(false);
      setVideoFailed(true);
      return;
    }
    if (shouldPlayVideo) {
      void video.play().catch(() => {
        setVideoPlaying(false);
      });
    } else {
      video.pause();
    }
  }, [shouldPlayVideo, videoFailed]);

  useEffect(() => {
    const video = videoRef.current;
    return () => {
      video?.pause();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
    };
  }, []);

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (effectiveReduced || isOffscreen || event.pointerType !== "mouse" || !sectionRef.current) {
      return;
    }
    const rect = sectionRef.current.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width;
    const ny = (event.clientY - rect.top) / rect.height;
    const parX = (nx - 0.5) * -10;
    const parY = (ny - 0.5) * -6;
    sectionRef.current.style.setProperty("--px-par-x", `${parX.toFixed(2)}px`);
    sectionRef.current.style.setProperty("--px-par-y", `${parY.toFixed(2)}px`);
    sectionRef.current.style.setProperty("--px-light-x", `${(nx * 100).toFixed(1)}%`);
    sectionRef.current.style.setProperty("--px-light-y", `${(ny * 100).toFixed(1)}%`);

    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
    }
    idleTimerRef.current = window.setTimeout(resetPointerLight, 2500);
  };

  const handlePointerLeave = () => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
    }
    resetPointerLight();
  };

  return (
    <div
      className={styles.heroScope}
      data-reduced-motion={effectiveReduced ? "true" : "false"}
      lang={locale}
    >
      <section
        ref={sectionRef}
        id="home-hero-stage"
        aria-labelledby="home-hero-title"
        data-ambient-visible={ambientVisible ? "true" : "false"}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={styles.heroStage}
      >
        {/* Layer 1: Local rights-verified Hero background video with poster-first & CSS fallback */}
        <div
          className={styles.layerBg}
          data-testid="home-hero-media-layer"
          data-hero-media-state={heroMediaState}
          aria-hidden="true"
        >
          {!posterFailed && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              ref={posterRef}
              src={HERO_POSTER_SRC}
              alt=""
              fetchPriority="high"
              decoding="async"
              data-testid="home-hero-poster"
              onError={() => setPosterFailed(true)}
              className={styles.heroBgMedia}
            />
          )}
          {!videoFailed && (
            <video
              ref={videoRef}
              src={HERO_VIDEO_SRC}
              poster={posterFailed ? undefined : HERO_POSTER_SRC}
              muted
              loop
              playsInline
              preload="metadata"
              data-testid="home-hero-video"
              data-video-playing={videoPlaying ? "true" : "false"}
              onPlay={() => setVideoPlaying(true)}
              onPause={() => setVideoPlaying(false)}
              onError={() => {
                setVideoPlaying(false);
                setVideoFailed(true);
              }}
              className={styles.heroBgVideo}
            />
          )}
        </div>

        {/* Layer 1b: Static H01-M ambient lighting */}
        <div className={styles.layerAmbient} data-testid="home-hero-ambient" aria-hidden="true" />

        {/* Layer 2: Subordinate Pointer-Responsive Directional Lighting */}
        <div className={styles.layerLight} aria-hidden="true" />

        {/* Layer 3: Editorial Legibility Gradient Mask */}
        <div className={styles.layerMask} aria-hidden="true" />

        {/* Layer 4: Subtle Optical Depth Rim */}
        <div className={styles.layerMotion} aria-hidden="true" />

        {/* Layer 5: Foreground Interactive Content */}
        <div className={styles.layerForeground}>
          <div className={styles.heroEditorial}>
            <h1 id="home-hero-title" className={styles.heroTitle}>
              {t.hero.title}
            </h1>
            <p className={styles.heroLead}>{t.hero.lead}</p>

            <div className={styles.heroActions}>
              <button
                ref={demoTriggerRef}
                type="button"
                data-testid="home-hero-demo-trigger"
                aria-controls="home-hero-inline-evaluator"
                aria-expanded={demoOpen}
                onClick={toggleDemo}
                className={styles.btnPrimary}
              >
                {demoOpen ? (locale === "th" ? "ปิดการวิเคราะห์" : "Close analysis") : t.hero.ctaPrimary}
              </button>
              <Link href="/decision-lab" className={styles.btnSecondary}>
                {t.hero.ctaSecondary}
              </Link>
            </div>
          </div>

          <aside
            className={styles.heroPreview}
            data-testid="home-hero-decision-preview"
            aria-label={locale === "th" ? "ตัวอย่างเปรียบเทียบกำไรจากข้อมูลสังเคราะห์" : "Synthetic gross profit comparison preview"}
            hidden={demoOpen}
          >
            <div className={styles.heroPreviewHeading}>
              <span className={styles.heroPreviewEyebrow}>DECISION LAB · H03</span>
              <span className={styles.heroPreviewCase}>
                {locale === "th" ? "ข้อมูลสังเคราะห์ · ฐานเทียบโปรโมชัน" : "Synthetic cases · baseline vs promotion"}
              </span>
            </div>
            <dl className={styles.heroPreviewMetrics}>
              <div>
                <dt>{locale === "th" ? "กำไรฐาน" : "Baseline gross profit"}</dt>
                <dd><HomeFinancialValue color="var(--px-profit-text)">{HOME_STUDIO_REFERENCE.proof.map.baseline.grossProfit}</HomeFinancialValue></dd>
              </div>
              <div>
                <dt>{locale === "th" ? "กำไรโปรโมชัน" : "Promotion gross profit"}</dt>
                <dd><HomeFinancialValue color="var(--px-profit-text)">{HOME_STUDIO_REFERENCE.proof.map.promotion.grossProfit}</HomeFinancialValue></dd>
              </div>
              <div>
                <dt>{locale === "th" ? "ผลต่าง" : "Change"}</dt>
                <dd><HomeFinancialValue color="var(--px-negative-text)">{HOME_STUDIO_REFERENCE.proof.map.delta.grossProfit}</HomeFinancialValue></dd>
              </div>
            </dl>
            <HomeStudioComparisonVisual
              isTh={locale === "th"}
              reducedMotion={effectiveReduced}
              compact
              className={styles.heroPreviewChart}
            />
            <p className={styles.heroPreviewNote}>
              {locale === "th"
                ? "ตัวเลขเป็นผลคำนวณตามสมมติฐาน ไม่ใช่การคาดการณ์ยอดขาย"
                : "Calculated from stated assumptions; this is not a sales forecast."}
            </p>
          </aside>

          <div
            id="home-hero-inline-evaluator"
            className={styles.heroEvaluatorWrap}
            hidden={!demoWasOpened || !demoOpen}
          >
            {demoWasOpened && <HomeHeroShowcase onClose={closeDemo} />}
          </div>

          <div className={styles.heroFooterBar} data-testid="home-hero-footer-bar">
            <span className={styles.syntheticNote}>{t.hero.syntheticNote}</span>
            {!videoFailed && (
              <button
                type="button"
                data-testid="home-hero-video-toggle"
                aria-pressed={manualPaused}
                aria-label={
                  manualPaused
                    ? locale === "th"
                      ? "เล่นวิดีโอพื้นหลัง"
                      : "Play background video"
                    : locale === "th"
                      ? "หยุดวิดีโอพื้นหลังชั่วคราว"
                      : "Pause background video"
                }
                onClick={() => setManualPaused((prev) => !prev)}
                className={styles.videoToggleBtn}
              >
                {manualPaused
                  ? locale === "th"
                    ? "เล่นพื้นหลัง"
                    : "Play backdrop"
                  : locale === "th"
                    ? "หยุดพื้นหลัง"
                    : "Pause backdrop"}
              </button>
            )}
          </div>
        </div>
      </section>

    </div>
  );
}
