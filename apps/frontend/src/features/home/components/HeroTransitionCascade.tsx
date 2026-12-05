"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

type CascadeParticle = {
  id: number;
  left: string;
  top: string;
  size: number;
  dy: number;
  dx: number;
  delay: string;
  duration: string;
  alpha: number;
  accent: boolean;
};

const PARTICLES: readonly CascadeParticle[] = [
  { id: 1, left: "6%", top: "14%", size: 2, dy: 44, dx: 4, delay: "0.1s", duration: "2.6s", alpha: 0.38, accent: true },
  { id: 2, left: "12%", top: "24%", size: 3, dy: 52, dx: -3, delay: "0.4s", duration: "2.9s", alpha: 0.32, accent: false },
  { id: 3, left: "19%", top: "10%", size: 2, dy: 58, dx: 5, delay: "0.2s", duration: "3.1s", alpha: 0.42, accent: true },
  { id: 4, left: "25%", top: "28%", size: 2, dy: 46, dx: -4, delay: "0.7s", duration: "2.7s", alpha: 0.3, accent: false },
  { id: 5, left: "31%", top: "18%", size: 3, dy: 54, dx: 3, delay: "0.3s", duration: "3.0s", alpha: 0.45, accent: true },
  { id: 6, left: "38%", top: "12%", size: 2, dy: 60, dx: -2, delay: "0.9s", duration: "2.8s", alpha: 0.34, accent: false },
  { id: 7, left: "44%", top: "26%", size: 2, dy: 48, dx: 6, delay: "0.5s", duration: "2.5s", alpha: 0.4, accent: true },
  { id: 8, left: "50%", top: "16%", size: 3, dy: 56, dx: -5, delay: "0.15s", duration: "3.2s", alpha: 0.36, accent: false },
  { id: 9, left: "56%", top: "22%", size: 2, dy: 50, dx: 4, delay: "0.6s", duration: "2.7s", alpha: 0.44, accent: true },
  { id: 10, left: "62%", top: "12%", size: 2, dy: 62, dx: -3, delay: "0.85s", duration: "3.0s", alpha: 0.32, accent: false },
  { id: 11, left: "68%", top: "24%", size: 3, dy: 48, dx: 5, delay: "0.35s", duration: "2.8s", alpha: 0.42, accent: true },
  { id: 12, left: "74%", top: "14%", size: 2, dy: 54, dx: -4, delay: "0.75s", duration: "2.9s", alpha: 0.3, accent: false },
  { id: 13, left: "80%", top: "20%", size: 2, dy: 58, dx: 3, delay: "0.25s", duration: "3.1s", alpha: 0.4, accent: true },
  { id: 14, left: "86%", top: "12%", size: 3, dy: 46, dx: -5, delay: "0.55s", duration: "2.6s", alpha: 0.34, accent: false },
  { id: 15, left: "92%", top: "26%", size: 2, dy: 50, dx: 4, delay: "0.95s", duration: "2.8s", alpha: 0.38, accent: true },
  { id: 16, left: "16%", top: "32%", size: 2, dy: 40, dx: -2, delay: "1.1s", duration: "2.4s", alpha: 0.28, accent: false },
  { id: 17, left: "48%", top: "30%", size: 2, dy: 42, dx: 2, delay: "1.0s", duration: "2.6s", alpha: 0.34, accent: true },
  { id: 18, left: "82%", top: "30%", size: 2, dy: 40, dx: -3, delay: "1.2s", duration: "2.5s", alpha: 0.3, accent: false },
];

export function HeroTransitionCascade() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setActive(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      data-hero-cascade="true"
      data-cascade-active={active ? "true" : "false"}
      className="px-hero-fade-seam pointer-events-none absolute inset-x-0 bottom-0 z-10 h-24 overflow-hidden sm:h-28"
    >
      {active
        ? PARTICLES.map((p) => {
            const style = {
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: p.delay,
              animationDuration: p.duration,
              "--px-p-dx": `${p.dx}px`,
              "--px-p-dy": `${p.dy}px`,
              "--px-p-alpha": String(p.alpha),
            } as CSSProperties;
            return (
              <span
                key={p.id}
                style={style}
                className={`px-cascade-particle absolute rounded-full ${
                  p.accent ? "bg-[var(--px-active-fill)]" : "bg-[var(--px-muted)]"
                }`}
              />
            );
          })
        : null}
    </div>
  );
}
