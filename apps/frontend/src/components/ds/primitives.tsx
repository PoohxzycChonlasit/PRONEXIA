import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from "react";
import { forwardRef } from "react";

export type DsTone =
  | "neutral"
  | "citron"
  | "forest"
  | "revenue"
  | "profit"
  | "cost"
  | "inventory"
  | "negative"
  | "unknown"
  | "blue"
  | "green"
  | "orange"
  | "violet"
  | "danger";

const BADGE_TONES: Record<DsTone, string> = {
  neutral: "bg-[var(--px-surface-raised)] text-[var(--px-text)] border-[var(--px-border)]",
  citron: "bg-[var(--px-citron)] text-[var(--px-graphite)] border-[var(--px-citron)]",
  forest: "bg-[var(--px-forest)] text-[var(--px-on-forest)] border-[var(--px-forest)]",
  revenue: "bg-[var(--px-revenue-surface)] text-[var(--px-revenue-text)] border-[var(--px-revenue)]",
  blue: "bg-[var(--px-revenue-surface)] text-[var(--px-revenue-text)] border-[var(--px-revenue)]",
  profit: "bg-[var(--px-profit-surface)] text-[var(--px-profit-text)] border-[var(--px-profit)]",
  green: "bg-[var(--px-profit-surface)] text-[var(--px-profit-text)] border-[var(--px-profit)]",
  cost: "bg-[var(--px-cost-surface)] text-[var(--px-cost-text)] border-[var(--px-cost)]",
  orange: "bg-[var(--px-cost-surface)] text-[var(--px-cost-text)] border-[var(--px-cost)]",
  inventory: "bg-[var(--px-inventory-surface)] text-[var(--px-inventory-text)] border-[var(--px-inventory)]",
  violet: "bg-[var(--px-inventory-surface)] text-[var(--px-inventory-text)] border-[var(--px-inventory)]",
  negative: "bg-[var(--px-negative-surface)] text-[var(--px-negative-text)] border-[var(--px-negative)]",
  danger: "bg-[var(--px-danger-surface)] text-[var(--px-negative-text)] border-[var(--px-negative)]",
  unknown: "bg-[var(--px-unknown-surface)] text-[var(--px-unknown-text)] border-[var(--px-unknown)]",
};

export function DsBadge({ children, tone = "neutral" }: { children: ReactNode; tone?: DsTone }) {
  return (
    <span className={"inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium " + BADGE_TONES[tone]}>
      {children}
    </span>
  );
}

export type DsNoticeTone = "neutral" | "success" | "warning" | "danger";

const NOTICE_TONES: Record<DsNoticeTone, string> = {
  neutral: "border-[var(--px-focus)] bg-[var(--px-surface-raised)] text-[var(--px-text)]",
  success: "border-[var(--px-profit)] bg-[var(--px-profit-surface)] text-[var(--px-profit-text)]",
  warning: "border-[var(--px-unknown)] bg-[var(--px-unknown-surface)] text-[var(--px-unknown-text)]",
  danger: "border-[var(--px-negative)] bg-[var(--px-danger-surface)] text-[var(--px-negative-text)]",
};

export function DsNotice({
  children,
  tone = "neutral",
  role = tone === "danger" ? "alert" : "status",
  className = "",
}: {
  children: ReactNode;
  tone?: DsNoticeTone;
  role?: "status" | "alert";
  className?: string;
}) {
  return (
    <div role={role} aria-live={role === "alert" ? "assertive" : "polite"} className={`min-w-0 border-l-2 pl-3 text-sm leading-6 ${NOTICE_TONES[tone]} ${className}`}>
      {children}
    </div>
  );
}

type ButtonVariant = "primary" | "secondary" | "citron" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-[var(--px-forest)] text-[var(--px-on-forest)] border-[var(--px-forest)] hover:bg-[var(--px-forest-hover)]",
  secondary: "bg-[var(--px-surface-raised)] text-[var(--px-ink)] border-[var(--px-border)] hover:bg-[var(--px-border)]",
  citron: "bg-[var(--px-citron)] text-[var(--px-graphite)] border-[var(--px-citron)] hover:bg-[var(--px-citron-hover)]",
  ghost: "bg-transparent text-[var(--px-text)] border-transparent hover:bg-[var(--px-surface-raised)]",
  danger: "bg-[var(--px-negative)] text-[var(--px-on-negative)] border-[var(--px-negative)] hover:bg-[var(--px-negative-text)]",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "min-h-7 px-2 py-0.5 text-xs",
  md: "min-h-8 px-2.5 py-1 text-[13px]",
  lg: "min-h-10 px-4 py-2 text-sm font-semibold",
};

export const DsButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
    leftIcon?: ReactNode;
    rightIcon?: ReactNode;
  }
>(function DsButton(
  {
    variant = "primary",
    size = "md",
    loading = false,
    leftIcon,
    rightIcon,
    disabled,
    className = "",
    children,
    ...props
  },
  ref,
) {
  return (
    <button
      {...props}
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || props["aria-busy"]}
      className={
        "inline-flex items-center justify-center gap-1.5 rounded-md border font-medium transition-[background-color,border-color,color,transform] duration-[var(--px-duration-fast)] ease-[var(--px-ease-standard)] active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)] disabled:cursor-not-allowed disabled:opacity-60 " +
        BUTTON_SIZES[size] +
        " " +
        BUTTON_VARIANTS[variant] +
        " " +
        className
      }
    >
      {loading ? (
        <span
          aria-hidden="true"
          className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : (
        leftIcon
      )}
      {children}
      {!loading ? rightIcon : null}
    </button>
  );
});

type DsInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  id: string;
  label: ReactNode;
  hint?: string;
  error?: string;
  density?: "default" | "comfortable";
};

export function DsInput({
  label,
  hint,
  error,
  density = "default",
  id,
  className = "",
  "aria-describedby": externalDescribedBy,
  "aria-invalid": externalInvalid,
  ...props
}: DsInputProps) {
  const hintId = id + "-hint";
  const errorId = id + "-error";
  const describedBy = [
    externalDescribedBy,
    error ? errorId : null,
    !error && hint ? hintId : null,
  ].filter(Boolean).join(" ") || undefined;

  return (
    <div className="space-y-0.5">
      <label htmlFor={id} className="block text-xs font-medium text-[var(--px-text)]">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : externalInvalid}
        aria-describedby={describedBy}
        {...props}
        className={
          "w-full rounded border bg-[var(--px-surface)] px-2.5 py-1.5 text-[13px] text-[var(--px-ink)] transition-colors placeholder:text-[var(--px-muted)] focus-visible:border-[var(--px-focus)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--px-focus)] disabled:cursor-not-allowed disabled:bg-[var(--px-surface-raised)] disabled:text-[var(--px-muted)] md:h-8 md:py-1 " +
          (density === "comfortable" ? "mt-1 min-h-11 rounded-lg bg-[var(--px-surface-raised)] py-2.5 " : "") +
          (error ? "border-[var(--px-negative)]" : "border-[var(--px-border)]") +
          " " +
          className
        }
      />
      {error ? (
        <p id={errorId} role="status" aria-live="polite" className="text-xs text-[var(--px-negative-text)]">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-[var(--px-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

type DsSelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> & {
  id: string;
  label: ReactNode;
};

export function DsSelect({
  label,
  id,
  children,
  className = "",
  ...props
}: DsSelectProps) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-semibold text-[var(--px-text)]">
        {label}
      </label>
      <select
        id={id}
        {...props}
        className={
          "w-full rounded-md border border-[var(--px-border)] bg-[var(--px-surface)] px-3 py-2 text-sm text-[var(--px-ink)] focus-visible:border-[var(--px-focus)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--px-focus)] disabled:cursor-not-allowed disabled:bg-[var(--px-surface-raised)] disabled:text-[var(--px-muted)] " +
          className
        }
      >
        {children}
      </select>
    </div>
  );
}

type KpiAccent =
  | "neutral"
  | "revenue"
  | "profit"
  | "cost"
  | "inventory"
  | "negative"
  | "unknown"
  | "blue"
  | "green"
  | "orange"
  | "violet";

const KPI_ACCENTS: Record<KpiAccent, { bar: string; text: string }> = {
  neutral: { bar: "border-t-[var(--px-border)]", text: "text-[var(--px-ink)]" },
  revenue: { bar: "border-t-[var(--px-revenue)]", text: "text-[var(--px-revenue-text)]" },
  blue: { bar: "border-t-[var(--px-revenue)]", text: "text-[var(--px-revenue-text)]" },
  profit: { bar: "border-t-[var(--px-profit)]", text: "text-[var(--px-profit-text)]" },
  green: { bar: "border-t-[var(--px-profit)]", text: "text-[var(--px-profit-text)]" },
  cost: { bar: "border-t-[var(--px-cost)]", text: "text-[var(--px-cost-text)]" },
  orange: { bar: "border-t-[var(--px-cost)]", text: "text-[var(--px-cost-text)]" },
  inventory: { bar: "border-t-[var(--px-inventory)]", text: "text-[var(--px-inventory-text)]" },
  violet: { bar: "border-t-[var(--px-inventory)]", text: "text-[var(--px-inventory-text)]" },
  negative: { bar: "border-t-[var(--px-negative)]", text: "text-[var(--px-negative-text)]" },
  unknown: { bar: "border-t-[var(--px-unknown)]", text: "text-[var(--px-unknown-text)]" },
};

export function DsKpiCard({
  label,
  value,
  subtext,
  accent = "neutral",
}: {
  label: string;
  value: string;
  subtext?: string;
  accent?: KpiAccent;
}) {
  const colors = KPI_ACCENTS[accent];
  return (
    <div className={"rounded-lg border border-[var(--px-border)] border-t-2 bg-[var(--px-surface)] p-2.5 shadow-xs " + colors.bar}>
      <p className="text-[11px] font-medium text-[var(--px-muted)]">{label}</p>
      <p className={"px-metric-num mt-0.5 break-words text-lg font-semibold tracking-tight " + colors.text}>{value}</p>
      {subtext ? <p className="mt-0.5 text-[11px] text-[var(--px-muted)]">{subtext}</p> : null}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--px-border)] pb-1.5">
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
        <h1 className="text-base font-bold tracking-tight text-[var(--px-ink)] sm:text-lg">{title}</h1>
        {description ? <p className="hidden text-xs text-[var(--px-muted)] md:inline">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-1.5">{actions}</div> : null}
    </header>
  );
}

export { DsDialog } from "../../ui/DsDialog";
