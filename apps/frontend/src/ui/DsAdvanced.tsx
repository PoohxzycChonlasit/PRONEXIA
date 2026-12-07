"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useAppLocale } from "../lib/app-locale";

export function DsAccordion({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details
      open={defaultOpen}
      className="group rounded-xl border border-[var(--px-border)] bg-[var(--px-surface)]"
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5 text-sm font-semibold text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]">
        <span>{title}</span>
        <span aria-hidden="true" className="text-xs text-[var(--px-muted)] transition-transform group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="border-t border-[var(--px-border)] px-4 py-3 text-xs leading-6 text-[var(--px-text)]">
        {children}
      </div>
    </details>
  );
}

export function DsProgress({
  value,
  max = 100,
  label,
}: {
  value: number;
  max?: number;
  label: string;
}) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
  const clamped = Math.max(0, Math.min(safeMax, Number.isFinite(value) ? value : 0));
  const pct = (clamped / safeMax) * 100;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs text-[var(--px-muted)]">
        <span>{label}</span>
        <span className="font-mono tabular-nums text-[var(--px-ink)]">{Math.round(pct)}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        className="h-2 w-full overflow-hidden rounded-full bg-[var(--px-surface-raised)]"
      >
        <div
          className="h-full rounded-full bg-[var(--px-active-text)] transition-all duration-[var(--px-duration-state)] motion-reduce:transition-none"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function DsChip({
  label,
  active = false,
  onClick,
  onRemove,
}: {
  label: string;
  active?: boolean;
  onClick?: () => void;
  onRemove?: () => void;
}) {
  const { isTh } = useAppLocale();
  return (
    <span
      className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${
        active
          ? "border-[var(--px-active-border)] bg-[var(--px-active-surface)] text-[var(--px-active-text)]"
          : "border-[var(--px-border-strong)] bg-[var(--px-surface-raised)] text-[var(--px-text)]"
      }`}
    >
      {onClick ? (
        <button
          type="button"
          aria-pressed={active}
          onClick={onClick}
          className="focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
        >
          {label}
        </button>
      ) : (
        <span>{label}</span>
      )}
      {onRemove ? (
        <button
          type="button"
          aria-label={isTh ? `ลบ ${label}` : `Remove ${label}`}
          onClick={onRemove}
          className="ml-0.5 rounded-full px-1 text-[10px] hover:bg-black/20 focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
        >
          ✕
        </button>
      ) : null}
    </span>
  );
}

export function DsButtonGroup({
  ariaLabel,
  children,
}: {
  ariaLabel: string;
  children: ReactNode;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex flex-wrap overflow-hidden rounded-lg border border-[var(--px-border-strong)] bg-[var(--px-surface)] divide-x divide-[var(--px-border)]"
    >
      {children}
    </div>
  );
}

export function DsDrawer({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { isTh } = useAppLocale();
  const ref = useRef<HTMLDialogElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const el = ref.current;
    if (!el) return;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!el.open) {
      if (typeof el.showModal === "function") el.showModal();
      else el.setAttribute("open", "");
    }
    return () => {
      if (el.open) el.close();
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    };
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-0 ml-auto h-full max-h-none w-full max-w-md border-l border-[var(--px-border-strong)] bg-[var(--px-surface)] p-0 text-[var(--px-ink)] backdrop:bg-[var(--px-backdrop)]"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-[var(--px-border)] px-5 py-4">
          <h3 className="text-base font-semibold text-[var(--px-ink)]">{title}</h3>
          <button
            type="button"
            aria-label={isTh ? "ปิด" : "Close"}
            onClick={onClose}
            className="grid size-9 place-items-center rounded-lg border border-[var(--px-control-border)] text-sm text-[var(--px-ink)] hover:bg-[var(--px-surface-raised)]"
          >
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </dialog>
  );
}
