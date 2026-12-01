import type { SVGProps } from "react";

export type DsIconProps = SVGProps<SVGSVGElement> & {
  size?: number;
  label?: string;
};

function makeIcon(paths: string) {
  return function DsIcon({ size = 18, label, className = "", ...props }: DsIconProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        role={label ? "img" : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
        className={`shrink-0 ${className}`}
        {...props}
      >
        <path d={paths} />
      </svg>
    );
  };
}

export const IconHome = makeIcon("M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z");
export const IconLab = makeIcon("M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3");
export const IconProducts = makeIcon("M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z");
export const IconReports = makeIcon("M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8ZM14 2v6h6M8 13h8M8 17h5");
export const IconDesignSystem = makeIcon("M12 3 3 8l9 5 9-5-9-5ZM3 12l9 5 9-5M3 16l9 5 9-5");
export const IconPlus = makeIcon("M12 5v14M5 12h14");
export const IconEdit = makeIcon("M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5Z");
export const IconTrash = makeIcon("M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6");
export const IconSearch = makeIcon("M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.35-4.35");
export const IconCheck = makeIcon("M20 6 9 17l-5-5");
export const IconAlert = makeIcon("M12 9v4M12 17h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z");
export const IconTrending = makeIcon("M22 7 13.5 15.5 8.5 10.5 2 17M16 7h6v6");
export const IconGlobe = makeIcon("M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z");
export const IconPlay = makeIcon("M6 4l14 8-14 8V4Z");
export const IconChevronRight = makeIcon("m9 18 6-6-6-6");
export const IconArrowUpRight = makeIcon("M7 17 17 7M7 7h10v10");

export const DS_ICON_CATALOG = [
  { name: "IconHome", category: "Navigation", Component: IconHome },
  { name: "IconLab", category: "Navigation", Component: IconLab },
  { name: "IconProducts", category: "Navigation", Component: IconProducts },
  { name: "IconReports", category: "Navigation", Component: IconReports },
  { name: "IconDesignSystem", category: "Navigation", Component: IconDesignSystem },
  { name: "IconPlus", category: "Action", Component: IconPlus },
  { name: "IconEdit", category: "Action", Component: IconEdit },
  { name: "IconTrash", category: "Action", Component: IconTrash },
  { name: "IconSearch", category: "Action", Component: IconSearch },
  { name: "IconCheck", category: "Status", Component: IconCheck },
  { name: "IconAlert", category: "Status", Component: IconAlert },
  { name: "IconTrending", category: "Financial", Component: IconTrending },
  { name: "IconGlobe", category: "Language", Component: IconGlobe },
  { name: "IconPlay", category: "Media", Component: IconPlay },
  { name: "IconChevronRight", category: "Directional", Component: IconChevronRight },
  { name: "IconArrowUpRight", category: "Directional", Component: IconArrowUpRight },
] as const;
