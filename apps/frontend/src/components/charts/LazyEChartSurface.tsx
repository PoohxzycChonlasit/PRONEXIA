"use client";

import dynamic from "next/dynamic";
import type { EChartSurfaceProps } from "./EChartSurface";

const DynamicEChartSurface = dynamic<EChartSurfaceProps>(
  () => import("./EChartSurface").then((mod) => mod.EChartSurface),
  {
    ssr: false,
    loading: () => (
      <div
        aria-hidden="true"
        className="h-full w-full animate-pulse rounded-lg bg-white/[0.03] motion-reduce:animate-none"
      />
    ),
  },
);

export function LazyEChartSurface(props: EChartSurfaceProps) {
  return <DynamicEChartSurface {...props} />;
}
