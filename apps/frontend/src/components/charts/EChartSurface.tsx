"use client";

/**
 * Modular Apache ECharts surface (Apache-2.0 License).
 * Uses tree-shaken echarts/core imports with CanvasRenderer,
 * ResizeObserver responsiveness, reduced-motion support, and strict cleanup on unmount.
 */
import { useEffect, useRef } from "react";
import * as echarts from "echarts/core";
import { BarChart, LineChart, PieChart, CustomChart } from "echarts/charts";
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
  | GridComponentOption
  | TooltipComponentOption
  | MarkLineComponentOption
  | MarkPointComponentOption
>;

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
  const containerRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = echarts.init(el, undefined, {
      renderer: "canvas",
      devicePixelRatio: typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1,
    });
    instanceRef.current = chart;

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

    return () => {
      resizeObserver.disconnect();
      if (instanceRef.current && !instanceRef.current.isDisposed()) {
        instanceRef.current.dispose();
      }
      instanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = instanceRef.current;
    if (!chart || chart.isDisposed()) return;
    chart.setOption(
      {
        ...option,
        animation: !reducedMotion,
        animationDuration: reducedMotion ? 0 : animationDuration,
        animationEasing: "cubicOut",
        animationDurationUpdate: reducedMotion ? 0 : animationDurationUpdate,
        animationEasingUpdate,
      },
      { notMerge },
    );
  }, [option, reducedMotion, animationDuration, animationDurationUpdate, animationEasingUpdate, notMerge]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      className={cn("min-w-0 w-full max-w-full", className)}
    />
  );
}
