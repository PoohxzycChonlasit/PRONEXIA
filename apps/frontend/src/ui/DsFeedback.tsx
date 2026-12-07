"use client";

import type { ReactNode } from "react";
import { useAppLocale } from "../lib/app-locale";

export function DsSkeleton({ className = "h-4 w-full" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse motion-reduce:animate-none rounded-md bg-[var(--px-surface-raised)] ${className}`}
    />
  );
}

export function DsSpinner({ label }: { label?: string }) {
  const { isTh } = useAppLocale();
  const resolvedLabel = label ?? (isTh ? "กำลังโหลด…" : "Loading…");
  return (
    <span role="status" className="inline-flex items-center gap-2 text-xs text-[var(--px-muted)]">
      <span
        aria-hidden="true"
        className="size-4 animate-spin rounded-full border-2 border-[var(--px-border-strong)] border-t-[var(--px-active-fill)]"
      />
      <span>{resolvedLabel}</span>
    </span>
  );
}

export function DsEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--px-border-strong)] bg-[var(--px-surface)] p-6 text-center">
      <p className="text-sm font-semibold text-[var(--px-ink)]">{title}</p>
      <p className="mt-1 text-xs leading-5 text-[var(--px-muted)]">{description}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}
