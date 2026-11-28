import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

export type DsTone = "neutral" | "citron" | "forest" | "blue" | "green" | "orange" | "violet" | "danger";

const BADGE_TONES: Record<DsTone, string> = {
  neutral: "bg-[#EAECE6] text-[#2A2D34] border-[#D5D8D0]",
  citron: "bg-[#E9F996] text-[#143326] border-[#C8EC2C]",
  forest: "bg-[#143326] text-[#F7F8F5] border-[#143326]",
  blue: "bg-blue-50 text-blue-800 border-blue-200",
  green: "bg-emerald-50 text-emerald-800 border-emerald-200",
  orange: "bg-amber-50 text-amber-800 border-amber-200",
  violet: "bg-violet-50 text-violet-800 border-violet-200",
  danger: "bg-red-50 text-red-800 border-red-200",
};

export function DsBadge({ children, tone = "neutral" }: { children: ReactNode; tone?: DsTone }) {
  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${BADGE_TONES[tone]}`}>
      {children}
    </span>
  );
}

type ButtonVariant = "primary" | "secondary" | "citron" | "ghost" | "danger";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-[#181A1F] text-[#F7F8F5] hover:bg-[#2A2D34] border-transparent",
  secondary: "bg-white text-[#181A1F] border-[#D5D8D0] hover:bg-[#F1F3EE]",
  citron: "bg-[#D9F94A] text-[#143326] border-[#C8EC2C] hover:bg-[#CEF230]",
  ghost: "bg-transparent text-[#2A2D34] border-transparent hover:bg-[#EAECE6]",
  danger: "bg-red-600 text-white border-transparent hover:bg-red-700",
};

export function DsButton({
  variant = "primary",
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#143326] disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON_VARIANTS[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function DsInput({
  label,
  hint,
  error,
  id,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-semibold uppercase tracking-wide text-[#4A4E58]">
        {label}
      </label>
      <input
        id={id}
        {...props}
        className={`w-full rounded-md border bg-white px-3 py-1.5 text-sm text-[#181A1F] transition-colors placeholder:text-[#8A8F9B] focus:border-[#143326] focus:outline-none disabled:bg-[#F1F3EE] disabled:text-[#8A8F9B] ${
          error ? "border-red-500" : "border-[#D5D8D0]"
        } ${className}`}
      />
      {error ? (
        <p className="text-xs text-red-700">{error}</p>
      ) : hint ? (
        <p className="text-xs text-[#686D78]">{hint}</p>
      ) : null}
    </div>
  );
}

export function DsSelect({
  label,
  id,
  children,
  className = "",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-semibold uppercase tracking-wide text-[#4A4E58]">
        {label}
      </label>
      <select
        id={id}
        {...props}
        className={`w-full rounded-md border border-[#D5D8D0] bg-white px-3 py-1.5 text-sm text-[#181A1F] focus:border-[#143326] focus:outline-none disabled:bg-[#F1F3EE] ${className}`}
      >
        {children}
      </select>
    </div>
  );
}

export function DsKpiCard({
  label,
  value,
  subtext,
  accent = "neutral",
}: {
  label: string;
  value: string;
  subtext?: string;
  accent?: "neutral" | "blue" | "green" | "orange" | "violet";
}) {
  const accentBar: Record<string, string> = {
    neutral: "border-t-[#181A1F]",
    blue: "border-t-blue-600",
    green: "border-t-emerald-600",
    orange: "border-t-amber-600",
    violet: "border-t-violet-600",
  };
  return (
    <div className={`rounded-lg border border-[#D5D8D0] border-t-4 ${accentBar[accent]} bg-white p-3.5 shadow-xs`}>
      <p className="text-xs font-medium text-[#686D78]">{label}</p>
      <p className="mt-1 text-xl font-semibold tracking-tight text-[#181A1F]">{value}</p>
      {subtext && <p className="mt-0.5 text-xs text-[#686D78]">{subtext}</p>}
    </div>
  );
}
