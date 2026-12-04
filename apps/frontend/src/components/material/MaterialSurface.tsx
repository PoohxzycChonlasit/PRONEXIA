import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";
import { cn } from "../../lib/cn";
import "./material.tokens.css";
import styles from "./MaterialSurface.module.css";

export type MaterialVariant = "satin-ceramic" | "clear-glass" | "pearl-ceramic";
export type MaterialRadius = "sm" | "md" | "lg" | "pill";

const VARIANT_CLASS: Record<MaterialVariant, string> = {
  "satin-ceramic": styles.satinCeramic,
  "clear-glass": styles.clearGlass,
  "pearl-ceramic": styles.pearlCeramic,
};

const RADIUS_CLASS: Record<MaterialRadius, string> = {
  sm: styles.radiusSm,
  md: styles.radiusMd,
  lg: styles.radiusLg,
  pill: styles.radiusPill,
};

export interface MaterialSurfaceProps<T extends ElementType = "div"> {
  as?: T;
  variant?: MaterialVariant;
  radius?: MaterialRadius;
  interactive?: boolean;
  className?: string;
  children?: ReactNode;
}

export function MaterialSurface<T extends ElementType = "div">({
  as,
  variant = "satin-ceramic",
  radius = "md",
  interactive = false,
  className,
  children,
  ...rest
}: MaterialSurfaceProps<T> & Omit<ComponentPropsWithoutRef<T>, keyof MaterialSurfaceProps<T>>) {
  const Component = as ?? "div";
  return (
    <Component
      data-material-variant={variant}
      className={cn(
        styles.surface,
        VARIANT_CLASS[variant],
        RADIUS_CLASS[radius],
        interactive && styles.interactive,
        className,
      )}
      {...rest}
    >
      {children}
    </Component>
  );
}

export function ContrastValuePill({
  color,
  className,
  children,
}: {
  color: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className={cn(styles.contrastPill, className)} style={{ color }}>
      {children}
    </span>
  );
}
