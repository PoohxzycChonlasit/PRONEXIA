"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { MotionConfig } from "motion/react";

interface HomeMotionContextValue {
  prefersReducedMotion: boolean;
  documentHidden: boolean;
  manualPaused: boolean;
  toggleManualPaused: () => void;
  effectiveReduced: boolean;
}

const HomeMotionContext = createContext<HomeMotionContextValue | null>(null);

function subscribeVisibility(callback: () => void) {
  if (typeof document === "undefined") return () => {};
  document.addEventListener("visibilitychange", callback);
  return () => document.removeEventListener("visibilitychange", callback);
}

function getVisibilitySnapshot(): boolean {
  return typeof document !== "undefined" ? document.hidden : false;
}

function getVisibilityServerSnapshot(): boolean {
  return false;
}

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  return typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot(): boolean {
  return false;
}

export function HomeMotionProvider({ children }: { children: ReactNode }) {
  const [manualPaused, setManualPaused] = useState(false);
  const toggleManualPaused = useCallback(() => {
    setManualPaused((current) => !current);
  }, []);

  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
  const documentHidden = useSyncExternalStore(
    subscribeVisibility,
    getVisibilitySnapshot,
    getVisibilityServerSnapshot,
  );

  const effectiveReduced = prefersReducedMotion || documentHidden || manualPaused;

  const value = useMemo<HomeMotionContextValue>(
    () => ({
      prefersReducedMotion,
      documentHidden,
      manualPaused,
      toggleManualPaused,
      effectiveReduced,
    }),
    [prefersReducedMotion, documentHidden, manualPaused, toggleManualPaused, effectiveReduced],
  );

  return (
    <HomeMotionContext.Provider value={value}>
      <MotionConfig reducedMotion={effectiveReduced ? "always" : "user"}>
        {children}
      </MotionConfig>
    </HomeMotionContext.Provider>
  );
}

export function useHomeMotion(): HomeMotionContextValue {
  const ctx = useContext(HomeMotionContext);
  if (!ctx) {
    throw new Error("useHomeMotion must be used within HomeMotionProvider");
  }
  return ctx;
}
