"use client";

import { useState } from "react";

export type DsProductThumbnailProps = {
  sku: string;
  name: string;
  category?: string | null;
  src?: string | null;
  size?: "sm" | "md";
};

export function DsProductThumbnail({
  sku,
  name,
  category,
  src,
  size = "sm",
}: DsProductThumbnailProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgFailed = Boolean(src) && failedSrc === src;
  const initials =
    sku
      .replace(/[^A-Za-z0-9]/g, "")
      .slice(0, 3)
      .toUpperCase() || name.slice(0, 2).toUpperCase();

  const boxClass = size === "md" ? "size-11 text-xs" : "size-9 text-[11px]";

  if (src && !imgFailed) {
    return (
      <span
        aria-hidden="true"
        title={`${sku} · ${name}${category ? ` (${category})` : ""}`}
        className={`relative inline-block shrink-0 overflow-hidden rounded-lg border border-[var(--px-border-strong)] bg-[var(--px-surface-raised)] ${boxClass}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      title={`${sku} · ${name}${category ? ` (${category})` : ""}`}
      className={`inline-grid shrink-0 place-items-center rounded-lg border border-[var(--px-border-strong)] bg-[var(--px-surface-raised)] font-mono font-bold tracking-tight text-[var(--px-ink)] shadow-inner ${boxClass}`}
    >
      {initials}
    </span>
  );
}
