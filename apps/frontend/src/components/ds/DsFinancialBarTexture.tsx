"use client";

import { useEffect, useRef } from "react";

const MAX_DEVICE_PIXEL_RATIO = 2;
const MAX_CANVAS_PIXELS = 1_000_000;

/**
 * Optional 2D texture for the semantic HTML financial bar beneath it.
 * The canvas contains no labels or interaction; the surrounding HTML remains
 * the complete visual and assistive-technology fallback.
 */
export function DsFinancialBarTexture({
  id,
  costShare,
  grossProfitShare,
  selected,
}: {
  id: string;
  costShare: number;
  grossProfitShare: number;
  selected: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const opacityRef = useRef(selected ? 1 : 0.42);
  const previousSelectedRef = useRef(selected);

  useEffect(() => {
    const canvasRefValue = canvasRef.current;
    if (!canvasRefValue) return;
    const hostRefValue = canvasRefValue.parentElement;
    if (!hostRefValue) return;
    const contextRefValue = canvasRefValue.getContext("2d");
    if (!contextRefValue) return;
    const canvas: HTMLCanvasElement = canvasRefValue;
    const host: HTMLElement = hostRefValue;
    const context: CanvasRenderingContext2D = contextRefValue;

    let width = 0;
    let height = 0;
    let backingWidth = 0;
    let backingHeight = 0;
    let pixelRatio = 1;
    let visible = true;
    let documentVisible = document.visibilityState === "visible";
    let frame = 0;
    let disposed = false;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const safeCostShare = Number.isFinite(costShare) ? Math.max(0, Math.min(100, costShare)) : 0;
    const safeProfitShare = Number.isFinite(grossProfitShare) ? Math.max(0, Math.min(100, grossProfitShare)) : 0;
    const targetOpacity = selected ? 1 : 0.42;

    function render(opacity: number) {
      if (disposed || width <= 0 || height <= 0) return;

      const nextPixelRatio = Math.min(
        window.devicePixelRatio || 1,
        MAX_DEVICE_PIXEL_RATIO,
        Math.sqrt(MAX_CANVAS_PIXELS / (width * height)),
      );
      const nextBackingWidth = Math.max(1, Math.round(width * nextPixelRatio));
      const nextBackingHeight = Math.max(1, Math.round(height * nextPixelRatio));
      if (nextBackingWidth !== backingWidth || nextBackingHeight !== backingHeight || nextPixelRatio !== pixelRatio) {
        canvas.width = nextBackingWidth;
        canvas.height = nextBackingHeight;
        backingWidth = nextBackingWidth;
        backingHeight = nextBackingHeight;
        pixelRatio = nextPixelRatio;
      }
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.clearRect(0, 0, width, height);

      const styles = getComputedStyle(canvas);
      const ink = styles.getPropertyValue("--px-ink").trim() || "#f4f6f0";
      const accent = styles.getPropertyValue("--px-active-fill").trim() || "#2e5c47";
      const costEnd = Math.min(width, width * safeCostShare / 100);
      const profitEnd = Math.min(width, costEnd + width * safeProfitShare / 100);
      const patternOpacity = 0.28 * opacity;

      // Diagonal weave marks make cost distinguishable without relying on hue.
      context.save();
      context.beginPath();
      context.rect(0, 0, costEnd, height);
      context.clip();
      context.strokeStyle = ink;
      context.globalAlpha = patternOpacity;
      context.lineWidth = 0.75;
      context.beginPath();
      for (let x = -height; x < costEnd; x += 8) {
        context.moveTo(x, height);
        context.lineTo(x + height, 0);
      }
      context.stroke();
      context.restore();

      // Small dots distinguish gross profit while leaving its exact width intact.
      context.save();
      context.beginPath();
      context.rect(costEnd, 0, Math.max(0, profitEnd - costEnd), height);
      context.clip();
      context.fillStyle = ink;
      context.globalAlpha = patternOpacity * 0.7;
      for (let x = costEnd + 4; x < profitEnd; x += 9) {
        for (let y = 5; y < height; y += 9) {
          context.beginPath();
          context.arc(x, y, 0.65, 0, Math.PI * 2);
          context.fill();
        }
      }
      context.restore();

      context.strokeStyle = accent;
      context.globalAlpha = selected ? 0.9 * opacity : 0.18 * opacity;
      context.lineWidth = selected ? 1.5 : 1;
      context.strokeRect(0.75, 0.75, Math.max(0, width - 1.5), Math.max(0, height - 1.5));
      canvas.dataset.ready = "true";
    }

    function drawCurrent() {
      if (visible && documentVisible) render(opacityRef.current);
    }

    function stopFrame() {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    }

    function animateSelection() {
      stopFrame();
      if (!visible || !documentVisible || motionQuery.matches) {
        opacityRef.current = targetOpacity;
        render(targetOpacity);
        return;
      }

      const from = opacityRef.current;
      const startedAt = performance.now();
      const duration = 180;
      const step = (now: number) => {
        if (disposed || !visible || !documentVisible) return;
        const progress = Math.min(1, (now - startedAt) / duration);
        const eased = progress * (2 - progress);
        opacityRef.current = from + (targetOpacity - from) * eased;
        render(opacityRef.current);
        if (progress < 1) frame = window.requestAnimationFrame(step);
        else frame = 0;
      };
      frame = window.requestAnimationFrame(step);
    }

    function resize() {
      const rect = host.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      drawCurrent();
    }

    function onVisibilityChange() {
      documentVisible = document.visibilityState === "visible";
      if (documentVisible) drawCurrent();
      else stopFrame();
    }

    function onMotionChange() {
      canvas.dataset.motion = motionQuery.matches ? "reduced" : "standard";
      if (motionQuery.matches) {
        stopFrame();
        opacityRef.current = targetOpacity;
      }
      drawCurrent();
    }

    function onContextLost(event: Event) {
      event.preventDefault();
      stopFrame();
      delete canvas.dataset.ready;
    }

    function onContextRestored() {
      resize();
    }

    canvas.dataset.motion = motionQuery.matches ? "reduced" : "standard";
    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(host);
    const intersectionObserver = typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          if (visible) drawCurrent();
          else stopFrame();
        })
      : null;
    intersectionObserver?.observe(host);
    if (!resizeObserver) window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibilityChange);
    motionQuery.addEventListener("change", onMotionChange);
    canvas.addEventListener("contextlost", onContextLost);
    canvas.addEventListener("contextrestored", onContextRestored);
    resize();

    const selectionChanged = previousSelectedRef.current !== selected;
    previousSelectedRef.current = selected;
    if (selectionChanged) animateSelection();
    else drawCurrent();

    return () => {
      disposed = true;
      stopFrame();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      if (!resizeObserver) window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      motionQuery.removeEventListener("change", onMotionChange);
      canvas.removeEventListener("contextlost", onContextLost);
      canvas.removeEventListener("contextrestored", onContextRestored);
    };
  }, [costShare, grossProfitShare, selected]);

  return (
    <canvas
      ref={canvasRef}
      data-testid={`financial-bar-texture-${id}`}
      data-selected={selected ? "true" : "false"}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full"
    />
  );
}
