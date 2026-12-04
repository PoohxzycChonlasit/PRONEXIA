"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useHomeHeroLocale } from "./home-hero-locale";
import { useHomeMotion } from "./home-motion-context";
import styles from "./home-hero.module.css";

export function HomeHeader() {
  const { locale, setLocale, t } = useHomeHeroLocale();
  const { paused, effectiveReduced, togglePaused } = useHomeMotion();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const toggleBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDrawerOpen(false);
        toggleBtnRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  return (
    <header
      className={`${styles.heroScope} ${styles.headerWrap}`}
      data-reduced-motion={effectiveReduced ? "true" : "false"}
      lang={locale}
    >
      <div className={styles.headerInner}>
        <div className={styles.navBar}>
          <Link href="/" className={styles.brand}>
            <span className={styles.brandMark} aria-hidden="true">
              P
            </span>
            <span>PRONEXIA</span>
          </Link>

          <nav aria-label={t.nav.primaryAria}>
            <ul className={styles.navLinks}>
              <li>
                <a href="#intelligence" className={styles.navLink}>
                  {t.nav.overview}
                </a>
              </li>
              <li>
                <Link href="/decision-lab" className={styles.navLink}>
                  {t.nav.lab}
                </Link>
              </li>
              <li>
                <Link href="/products" className={styles.navLink}>
                  {t.nav.products}
                </Link>
              </li>
              <li>
                <Link href="/reports" className={styles.navLink}>
                  {t.nav.reports}
                </Link>
              </li>
            </ul>
          </nav>

          <div className={styles.navControls}>
            <div className={styles.langSwitch} role="group" aria-label={t.nav.langSwitchAria}>
              <button
                type="button"
                className={styles.langBtn}
                data-hero-lang="th"
                aria-pressed={locale === "th"}
                onClick={() => setLocale("th")}
              >
                TH
              </button>
              <button
                type="button"
                className={styles.langBtn}
                data-hero-lang="en"
                aria-pressed={locale === "en"}
                onClick={() => setLocale("en")}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              className={`${styles.motionBtn} ${styles.desktopOnly}`}
              data-hero-motion-toggle="desktop"
              aria-pressed={paused}
              onClick={togglePaused}
            >
              {paused ? t.nav.resumeMotion : t.nav.pauseMotion}
            </button>

            <button
              ref={toggleBtnRef}
              type="button"
              className={styles.menuToggle}
              aria-expanded={drawerOpen}
              aria-controls="home-hero-mobile-drawer"
              aria-label={t.nav.menuToggleAria}
              onClick={() => setDrawerOpen((prev) => !prev)}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <path
                  d="M3 5.5H15M3 9H15M3 12.5H15"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>

        {drawerOpen && (
          <div
            id="home-hero-mobile-drawer"
            className={styles.mobileDrawer}
            role="region"
            aria-label={t.nav.mobileDrawerAria}
          >
            <a
              href="#intelligence"
              className={styles.mobileDrawerLink}
              onClick={() => setDrawerOpen(false)}
            >
              {t.nav.overview}
            </a>
            <Link
              href="/decision-lab"
              className={styles.mobileDrawerLink}
              onClick={() => setDrawerOpen(false)}
            >
              {t.nav.lab}
            </Link>
            <Link
              href="/products"
              className={styles.mobileDrawerLink}
              onClick={() => setDrawerOpen(false)}
            >
              {t.nav.products}
            </Link>
            <Link
              href="/reports"
              className={styles.mobileDrawerLink}
              onClick={() => setDrawerOpen(false)}
            >
              {t.nav.reports}
            </Link>
            <button
              type="button"
              className={styles.motionBtn}
              data-hero-motion-toggle="mobile"
              aria-pressed={paused}
              onClick={togglePaused}
            >
              {paused ? t.nav.resumeMotion : t.nav.pauseMotion}
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
