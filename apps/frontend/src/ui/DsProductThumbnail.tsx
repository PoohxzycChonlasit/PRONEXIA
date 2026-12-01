"use client";

export type DsProductThumbnailProps = {
  sku: string;
  name: string;
  category?: string | null;
  size?: "sm" | "md";
};

export function DsProductThumbnail({
  sku,
  name,
  category,
  size = "sm",
}: DsProductThumbnailProps) {
  const initials = sku
    .replace(/[^A-Za-z0-9]/g, "")
    .slice(0, 3)
    .toUpperCase() || name.slice(0, 2).toUpperCase();

  const boxClass = size === "md" ? "size-11 text-xs" : "size-9 text-[11px]";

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
