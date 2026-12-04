import type { CSSProperties, ReactNode } from "react";

export function HomeFinancialValue({
  color,
  className = "",
  children,
}: {
  color: string;
  className?: string;
  children: ReactNode;
}) {
  const style: CSSProperties = {
    color,
    textShadow: "0 1px 1px rgba(17, 19, 18, 0.62), 0 0 1px rgba(17, 19, 18, 0.72)",
  };
  return (
    <span className={`inline-block font-semibold tabular-nums ${className}`} style={style}>
      {children}
    </span>
  );
}
