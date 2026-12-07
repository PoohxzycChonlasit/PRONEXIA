"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { DsButton } from "../components/ds/primitives";
import { useAppLocale } from "../lib/app-locale";
import { IconSearch } from "./DsIcons";

export function DsSearchInput({
  value,
  onChange,
  placeholder,
  ariaLabel,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}) {
  const { isTh } = useAppLocale();
  const resolvedPlaceholder = placeholder ?? (isTh ? "ค้นหา…" : "Search…");
  const resolvedAriaLabel = ariaLabel ?? (isTh ? "ค้นหา" : "Search");
  return (
    <div className="relative flex items-center">
      <IconSearch size={16} className="pointer-events-none absolute left-3 text-[var(--px-muted)]" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={resolvedPlaceholder}
        aria-label={resolvedAriaLabel}
        className="min-h-10 w-full rounded-lg border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] py-2 pl-9 pr-9 text-sm text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]"
      />
      {value ? (
        <button
          type="button"
          aria-label={isTh ? "ล้างคำค้นหา" : "Clear search"}
          onClick={() => onChange("")}
          className="absolute right-2 grid size-7 place-items-center rounded text-[var(--px-muted)] hover:bg-[var(--px-surface)] hover:text-[var(--px-ink)]"
        >
          <span aria-hidden="true" className="text-sm leading-none">×</span>
        </button>
      ) : null}
    </div>
  );
}

export function DsSlider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (next: number) => void;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <label htmlFor={id} className="font-medium text-[var(--px-ink)]">{label}</label>
        <span className="font-mono tabular-nums text-[var(--px-active-text)]">{value}{unit}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer accent-[var(--px-active-text)]"
      />
    </div>
  );
}

export function DsBreadcrumbs({
  items,
}: {
  items: ReadonlyArray<{ label: string; href?: string }>;
}) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--px-muted)]">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="flex items-center gap-1.5">
              {idx > 0 ? <span aria-hidden="true">/</span> : null}
              {isLast || !item.href ? (
                <span aria-current={isLast ? "page" : undefined} className={isLast ? "font-semibold text-[var(--px-ink)]" : undefined}>
                  {item.label}
                </span>
              ) : (
                <a href={item.href} className="hover:text-[var(--px-ink)] hover:underline">
                  {item.label}
                </a>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function DsPagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (next: number) => void;
}) {
  const { isTh } = useAppLocale();
  return (
    <nav aria-label={isTh ? "การแบ่งหน้า" : "Pagination"} className="inline-flex items-center gap-2">
      <DsButton size="sm" variant="secondary" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        {isTh ? "ก่อนหน้า" : "Previous"}
      </DsButton>
      <span className="px-2 font-mono text-xs tabular-nums text-[var(--px-text)]">
        {isTh ? `หน้า ${page} / ${totalPages}` : `Page ${page} / ${totalPages}`}
      </span>
      <DsButton size="sm" variant="secondary" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
        {isTh ? "ถัดไป" : "Next"}
      </DsButton>
    </nav>
  );
}

export function DsToast({
  message,
  tone = "neutral",
  onDismiss,
}: {
  message: string;
  tone?: "neutral" | "success" | "warning" | "danger";
  onDismiss?: () => void;
}) {
  const { isTh } = useAppLocale();
  const borderClass =
    tone === "success"
      ? "border-[var(--px-profit)]"
      : tone === "warning"
        ? "border-[var(--px-unknown)]"
        : tone === "danger"
          ? "border-[var(--px-negative)]"
          : "border-[var(--px-border-strong)]";
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center justify-between gap-3 rounded-lg border ${borderClass} bg-[var(--px-surface-raised)] px-3.5 py-2.5 text-xs text-[var(--px-ink)] shadow-lg`}
    >
      <span>{message}</span>
      {onDismiss ? (
        <button
          type="button"
          aria-label={isTh ? "ปิดการแจ้งเตือน" : "Dismiss notification"}
          onClick={onDismiss}
          className="rounded p-1 text-[var(--px-muted)] hover:bg-[var(--px-surface)] hover:text-[var(--px-ink)]"
        >
          <span aria-hidden="true" className="text-sm leading-none">×</span>
        </button>
      ) : null}
    </div>
  );
}

export function DsDescriptionList({
  items,
}: {
  items: ReadonlyArray<{ term: string; value: ReactNode }>;
}) {
  return (
    <dl className="grid gap-2 sm:grid-cols-2">
      {items.map((item, idx) => (
        <div key={`${item.term}-${idx}`} className="rounded-lg border border-[var(--px-border)] bg-[var(--px-surface-raised)] px-3 py-2">
          <dt className="text-[11px] text-[var(--px-muted)]">{item.term}</dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--px-ink)]">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DsToggleButton({
  pressed,
  onPressedChange,
  children,
}: {
  pressed: boolean;
  onPressedChange: (next: boolean) => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={() => onPressedChange(!pressed)}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)] ${
        pressed
          ? "border-[var(--px-active-border)] bg-[var(--px-active-surface)] text-[var(--px-active-text)]"
          : "border-[var(--px-control-border)] bg-[var(--px-surface)] text-[var(--px-ink)] hover:bg-[var(--px-surface-raised)]"
      }`}
    >
      {children}
    </button>
  );
}

export function DsAlertDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { isTh } = useAppLocale();
  const resolvedConfirmLabel = confirmLabel ?? (isTh ? "ยืนยัน" : "Confirm");
  const resolvedCancelLabel = cancelLabel ?? (isTh ? "ยกเลิก" : "Cancel");
  const ref = useRef<HTMLDialogElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!open || !el) return;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!el.open && typeof el.showModal === "function") el.showModal();
    return () => {
      if (el.open) el.close();
      previousFocusRef.current?.focus();
    };
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-modal="true"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      className="fixed inset-0 z-50 m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-[var(--px-negative)] bg-[var(--px-surface)] p-5 text-[var(--px-ink)] shadow-2xl backdrop:bg-black/75"
    >
      <h2 className="text-base font-semibold text-[var(--px-ink)]">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-[var(--px-muted)]">{description}</p>
      <div className="mt-5 flex justify-end gap-2">
        <DsButton size="sm" variant="secondary" onClick={onCancel}>{resolvedCancelLabel}</DsButton>
        <DsButton size="sm" variant="danger" onClick={onConfirm}>{resolvedConfirmLabel}</DsButton>
      </div>
    </dialog>
  );
}
