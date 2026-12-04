"use client";

/**
 * NumberTicker adapted from Magic UI (https://magicui.design/docs/components/number-ticker)
 * MIT License. Uses motion/react (MIT) with reduced-motion and pause awareness.
 */
import { useCallback, useEffect, useRef } from "react";
import { useInView, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { cn } from "../../lib/cn";

export interface NumberTickerProps {
  value: number;
  startValue?: number;
  decimalPlaces?: number;
  prefix?: string;
  suffix?: string;
  disabled?: boolean;
  className?: string;
}

export function NumberTicker({
  value,
  startValue = 0,
  decimalPlaces = 0,
  prefix = "",
  suffix = "",
  disabled = false,
  className,
}: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const prefersReduced = useReducedMotion();
  const isStatic = disabled || Boolean(prefersReduced);
  const motionValue = useMotionValue(isStatic ? value : startValue);
  const springValue = useSpring(motionValue, {
    damping: 40,
    stiffness: 180,
  });
  const isInView = useInView(ref, { once: true, margin: "0px" });

  const formatNumber = useCallback(
    (n: number) => {
      const formatted = Intl.NumberFormat("en-US", {
        minimumFractionDigits: decimalPlaces,
        maximumFractionDigits: decimalPlaces,
      }).format(Number(n.toFixed(decimalPlaces)));
      return `${prefix}${formatted}${suffix}`;
    },
    [decimalPlaces, prefix, suffix],
  );

  useEffect(() => {
    if (isStatic) {
      motionValue.set(value);
      if (ref.current) {
        ref.current.textContent = formatNumber(value);
      }
      return;
    }
    if (isInView) {
      if (motionValue.get() === value && ref.current) {
        ref.current.textContent = formatNumber(value);
      } else {
        motionValue.set(value);
      }
    }
  }, [isInView, isStatic, value, motionValue, formatNumber]);

  useEffect(() => {
    if (isStatic) return;
    return springValue.on("change", (latest) => {
      if (ref.current) {
        ref.current.textContent = formatNumber(latest);
      }
    });
  }, [springValue, isStatic, formatNumber]);

  return (
    <span ref={ref} className={cn("inline-block tabular-nums", className)}>
      {formatNumber(isStatic || isInView ? value : startValue)}
    </span>
  );
}
