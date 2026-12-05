"use client";

import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";

export function DsCard({
  elevated = false,
  className = "",
  children,
}: {
  elevated?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`rounded-xl border border-[var(--px-border)] p-4 ${
        elevated ? "bg-[var(--px-surface-raised)]" : "bg-[var(--px-surface)]"
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function DsSeparator({ className = "" }: { className?: string }) {
  return <hr className={`border-0 border-t border-[var(--px-border)] ${className}`} />;
}

export function DsIconButton({
  label,
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-grid size-10 place-items-center rounded-lg border border-[var(--px-control-border)] bg-[var(--px-surface)] text-[var(--px-ink)] transition-colors hover:bg-[var(--px-surface-raised)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)] disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function DsTextarea({
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`w-full rounded-lg border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] px-3 py-2 text-sm text-[var(--px-ink)] placeholder:text-[var(--px-muted)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--px-focus)] disabled:cursor-not-allowed disabled:opacity-55 ${className}`}
      {...props}
    />
  );
}

export function DsCheckbox({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <label className={`inline-flex min-h-10 cursor-pointer items-center gap-2.5 text-sm text-[var(--px-text)] ${disabled ? "cursor-not-allowed opacity-55" : ""}`}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 accent-[var(--px-brand-green)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]"
      />
      <span>{label}</span>
    </label>
  );
}

export function DsRadioGroup<T extends string>({
  name,
  value,
  onChange,
  options,
}: {
  name: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly { value: T; label: string }[];
}) {
  return (
    <div role="radiogroup" className="flex flex-wrap gap-3">
      {options.map((opt) => (
        <label key={opt.value} className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm text-[var(--px-text)]">
          <input
            type="radio"
            name={name}
            value={opt.value}
            checked={value === opt.value}
            onChange={() => onChange(opt.value)}
            className="size-4 accent-[var(--px-brand-green)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]"
          />
          <span>{opt.label}</span>
        </label>
      ))}
    </div>
  );
}

export function DsSwitch({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex min-h-10 items-center gap-2.5 text-sm text-[var(--px-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)] disabled:cursor-not-allowed disabled:opacity-55"
    >
      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-11 items-center rounded-full border transition-colors ${
          checked ? "border-[var(--px-active-text)] bg-[var(--px-active-surface)]" : "border-[var(--px-control-border)] bg-[var(--px-surface-raised)]"
        }`}
      >
        <span
          className={`inline-block size-4 rounded-full transition-transform ${
            checked ? "translate-x-5 bg-[var(--px-active-text)]" : "translate-x-1 bg-[var(--px-muted)]"
          }`}
        />
      </span>
      <span>{label}</span>
    </button>
  );
}

export function DsTabs<T extends string>({
  ariaLabel,
  value,
  onChange,
  items,
}: {
  ariaLabel: string;
  value: T;
  onChange: (value: T) => void;
  items: readonly { value: T; label: string }[];
}) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  return (
    <div role="tablist" aria-label={ariaLabel} className="inline-flex flex-wrap gap-1 rounded-lg border border-[var(--px-border)] bg-[var(--px-canvas)] p-1">
      {items.map((item, idx) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            ref={(el) => { tabRefs.current[idx] = el; }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.value)}
            onKeyDown={(e) => {
              let next = -1;
              if (e.key === "ArrowRight") next = (idx + 1) % items.length;
              else if (e.key === "ArrowLeft") next = (idx - 1 + items.length) % items.length;
              else if (e.key === "Home") next = 0;
              else if (e.key === "End") next = items.length - 1;
              if (next >= 0) {
                e.preventDefault();
                onChange(items[next].value);
                tabRefs.current[next]?.focus();
              }
            }}
            className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--px-focus)] ${
              active
                ? "bg-[var(--px-active-surface)] text-[var(--px-active-text)]"
                : "text-[var(--px-text)] hover:bg-[var(--px-surface-raised)]"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export function DsDropdownMenu({
  triggerLabel,
  items,
}: {
  triggerLabel: string;
  items: readonly { id: string; label: string; onSelect: () => void }[];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!open) return;
    itemRefs.current[0]?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--px-control-border)] bg-[var(--px-surface)] px-3.5 py-2 text-sm font-medium text-[var(--px-ink)] hover:bg-[var(--px-surface-raised)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]"
      >
        {triggerLabel}
        <span aria-hidden="true" className="text-xs text-[var(--px-muted)]">▾</span>
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute left-0 z-30 mt-1.5 min-w-44 rounded-lg border border-[var(--px-border-strong)] bg-[var(--px-surface)] p-1 shadow-xl"
        >
          {items.map((item, idx) => (
            <button
              key={item.id}
              ref={(el) => { itemRefs.current[idx] = el; }}
              type="button"
              role="menuitem"
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  itemRefs.current[(idx + 1) % items.length]?.focus();
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  itemRefs.current[(idx - 1 + items.length) % items.length]?.focus();
                }
              }}
              onClick={() => {
                item.onSelect();
                setOpen(false);
                triggerRef.current?.focus();
              }}
              className="flex w-full items-center rounded-md px-3 py-2 text-left text-sm text-[var(--px-text)] hover:bg-[var(--px-surface-raised)] hover:text-[var(--px-ink)] focus-visible:outline-2 focus-visible:outline-[var(--px-focus)]"
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function DsTooltip({
  content,
  children,
}: {
  content: string;
  children: ReactNode;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!visible) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setVisible(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible]);

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
      aria-describedby={visible ? id : undefined}
    >
      {children}
      {visible ? (
        <span className="absolute bottom-full left-1/2 z-30 -translate-x-1/2 pb-1.5">
          <span
            id={id}
            role="tooltip"
            className="block whitespace-nowrap rounded-md border border-[var(--px-border-strong)] bg-[var(--px-surface-raised)] px-2.5 py-1 text-xs text-[var(--px-ink)] shadow-lg"
          >
            {content}
          </span>
        </span>
      ) : null}
    </span>
  );
}

export function DsPopover({
  triggerLabel,
  children,
}: {
  triggerLabel: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    function onClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex min-h-10 items-center rounded-lg border border-[var(--px-control-border)] bg-[var(--px-surface)] px-3.5 py-2 text-sm font-medium text-[var(--px-ink)] hover:bg-[var(--px-surface-raised)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]"
      >
        {triggerLabel}
      </button>
      {open ? (
        <div
          role="region"
          aria-label={triggerLabel}
          className="absolute left-0 z-30 mt-2 w-64 rounded-xl border border-[var(--px-border-strong)] bg-[var(--px-surface)] p-3.5 text-xs leading-5 text-[var(--px-text)] shadow-xl"
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}
