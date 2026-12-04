import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MaterialsSection } from "./ExtendedDesignSystemSections";

describe("Design System material specimens", () => {
  it("renders scoped A/D/E variants with compact, normal, focus, and opaque fallback examples", () => {
    const html = renderToStaticMarkup(createElement(MaterialsSection));

    expect(html).toContain('class="pxMaterialScope');
    for (const [id, variant] of [
      ["a", "satin-ceramic"],
      ["d", "clear-glass"],
      ["e", "pearl-ceramic"],
    ]) {
      expect(html).toContain(`data-testid="material-${id}-normal"`);
      expect(html).toContain(`data-testid="material-${id}-compact"`);
      expect(html).toContain(`data-material-variant="${variant}"`);

      const normalSpecimen = html.match(new RegExp(`<div(?=[^>]*data-testid="material-${id}-normal")[^>]*>`))?.[0];
      const compactSpecimen = html.match(new RegExp(`<div(?=[^>]*data-testid="material-${id}-compact")[^>]*>`))?.[0];
      expect(normalSpecimen).toContain('data-material-density="normal"');
      expect(compactSpecimen).toContain('data-material-density="compact"');
      expect(normalSpecimen).not.toMatch(/(?:^|\\s)(?:p-4|px-3|py-2)(?:\\s|$)/);
      expect(compactSpecimen).not.toMatch(/(?:^|\\s)(?:p-4|px-3|py-2)(?:\\s|$)/);
    }

    expect(html).toContain('data-material-depth="standard"');
    expect(html).toContain('data-material-depth="subtle"');
    expect(html).toContain('data-testid="material-d-opaque-fallback"');
    expect(html).toContain('data-material-transparency="opaque"');
    expect(html).toContain("Opaque fallback");

    const focusButton = html.match(/<button(?=[^>]*data-testid="material-interactive-focus")[^>]*>/)?.[0];
    expect(focusButton).toContain('type="button"');
    expect(focusButton).toContain('data-material-density="normal"');
    expect(focusButton).toContain("interactive");
    expect(focusButton).toContain("min-h-11");

    const materialCss = readFileSync(new URL("../../../components/material/MaterialSurface.module.css", import.meta.url), "utf8");
    expect(materialCss).toContain(".interactive:focus-visible");
    expect(materialCss).toContain("@media (prefers-reduced-motion: reduce)");
  });

  it("preserves the existing dark workspace and seam specimens", () => {
    const html = renderToStaticMarkup(createElement(MaterialsSection));

    expect(html).toContain("--px-surface");
    expect(html).toContain("--px-surface-raised");
    expect(html).toContain("px-glass-nav");
    expect(html).toContain("px-hero-fade-seam");
    expect(html).toContain("px-section-fade-rule");
  });
});
