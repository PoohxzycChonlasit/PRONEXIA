"use client";

/**
 * Modular Apache ECharts surface (Apache-2.0 License).
 * Uses tree-shaken echarts/core imports with CanvasRenderer,
 * ResizeObserver responsiveness, reduced-motion support, and strict cleanup on unmount.
 */
import { useEffect, useRef, useSyncExternalStore } from "react";
import * as echarts from "echarts/core";
import { BarChart, LineChart, PieChart, CustomChart, ScatterChart } from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  MarkLineComponent,
  MarkPointComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { ComposeOption } from "echarts/core";
import type {
  BarSeriesOption,
  LineSeriesOption,
  PieSeriesOption,
  CustomSeriesOption,
  ScatterSeriesOption,
} from "echarts/charts";
import type {
  GridComponentOption,
  TooltipComponentOption,
  MarkLineComponentOption,
  MarkPointComponentOption,
} from "echarts/components";
import { cn } from "../../lib/cn";

echarts.use([
  BarChart,
  LineChart,
  PieChart,
  CustomChart,
  ScatterChart,
  GridComponent,
  TooltipComponent,
  MarkLineComponent,
  MarkPointComponent,
  CanvasRenderer,
]);

export type PronexiaEChartsOption = ComposeOption<
  | BarSeriesOption
  | LineSeriesOption
  | PieSeriesOption
  | CustomSeriesOption
  | ScatterSeriesOption
  | GridComponentOption
  | TooltipComponentOption
  | MarkLineComponentOption
  | MarkPointComponentOption
>;

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(onChange: () => void) {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => undefined;
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function getReducedMotionSnapshot() {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(REDUCED_MOTION_QUERY).matches
    : false;
}

export interface EChartSurfaceProps {
  option: PronexiaEChartsOption;
  ariaLabel: string;
  reducedMotion?: boolean;
  animationDuration?: number;
  animationDurationUpdate?: number;
  animationEasingUpdate?: "cubicInOut" | "cubicOut" | "linear";
  notMerge?: boolean;
  className?: string;
}

function resolveThemeValues<T>(value: T, styles: CSSStyleDeclaration): T {
  if (typeof value === "string") {
    return value.replace(/var\((--[\w-]+)(?:,\s*([^)]*))?\)/g, (_match, token: string, fallback?: string) => {
      return styles.getPropertyValue(token).trim() || fallback?.trim() || "transparent";
    }) as T;
  }
  if (Array.isArray(value)) return value.map((item) => resolveThemeValues(item, styles)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, nested]) => [key, resolveThemeValues(nested, styles)]),
    ) as T;
  }
  return value;
}

export function EChartSurface({
  option,
  ariaLabel,
  reducedMotion = false,
  animationDuration = 420,
  animationDurationUpdate = 800,
  animationEasingUpdate = "cubicInOut",
  notMerge = true,
  className,
}: EChartSurfaceProps) {
  const systemPrefersReducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    () => false,
  );
  const effectiveReducedMotion = reducedMotion || systemPrefersReducedMotion;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<echarts.ECharts | null>(null);
  const optionRef = useRef(option);
  const configRef = useRef({ reducedMotion: effectiveReducedMotion, animationDuration, animationDurationUpdate, animationEasingUpdate, notMerge });
  const applyOptionRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = echarts.init(el, undefined, {
      renderer: "canvas",
      devicePixelRatio: typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1,
    });
    instanceRef.current = chart;

    const applyOption = () => {
      const current = instanceRef.current;
      if (!current || current.isDisposed()) return;
      const config = configRef.current;
      const resolvedOption = resolveThemeValues(optionRef.current, getComputedStyle(el));
      current.setOption(
        {
          ...resolvedOption,
          animation: !config.reducedMotion,
          animationDuration: config.reducedMotion ? 0 : config.animationDuration,
          animationEasing: "cubicOut",
          animationDurationUpdate: config.reducedMotion ? 0 : config.animationDurationUpdate,
          animationEasingUpdate: config.animationEasingUpdate,
        },
        { notMerge: config.notMerge },
      );
    };
    applyOptionRef.current = applyOption;

    const themeObserver = new MutationObserver(applyOption);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-workspace-theme"],
    });

    let lastWidth = chart.getWidth();
    let lastHeight = chart.getHeight();
    const resizeObserver = new ResizeObserver(() => {
      const current = instanceRef.current;
      if (!current || current.isDisposed()) return;
      const width = Math.floor(el.clientWidth);
      const height = Math.floor(el.clientHeight);
      if (width > 0 && height > 0 && (width !== lastWidth || height !== lastHeight)) {
        current.resize({ width, height });
        lastWidth = width;
        lastHeight = height;
      }
    });
    resizeObserver.observe(el);
    applyOption();

    return () => {
      resizeObserver.disconnect();
      themeObserver.disconnect();
      if (instanceRef.current && !instanceRef.current.isDisposed()) {
        instanceRef.current.dispose();
      }
      instanceRef.current = null;
      applyOptionRef.current = () => undefined;
    };
  }, []);

  useEffect(() => {
    optionRef.current = option;
    configRef.current = { reducedMotion: effectiveReducedMotion, animationDuration, animationDurationUpdate, animationEasingUpdate, notMerge };
    applyOptionRef.current();
  }, [option, effectiveReducedMotion, animationDuration, animationDurationUpdate, animationEasingUpdate, notMerge]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      data-reduced-motion={effectiveReducedMotion ? "true" : "false"}
      className={cn("min-w-0 w-full max-w-full", className)}
    />
  );
}
