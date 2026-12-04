import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MaterialSurface } from "./MaterialSurface";

describe("MaterialSurface compatibility", () => {
  it("keeps the existing default free of density padding and forwards semantic props", () => {
    const html = renderToStaticMarkup(createElement(MaterialSurface, {
      as: "section", variant: "clear-glass", "aria-label": "Existing surface",
    }, "Content"));
    expect(html).toContain('data-material-variant="clear-glass"');
    expect(html).toContain('data-material-depth="standard"');
    expect(html).toContain('data-material-transparency="auto"');
    expect(html).not.toContain("data-material-density");
    expect(html).toContain('aria-label="Existing surface"');
  });

  it("exposes density, depth and opaque fallback independently", () => {
    const html = renderToStaticMarkup(createElement(MaterialSurface, {
      as: "button", type: "button", variant: "pearl-ceramic", density: "compact",
      depth: "subtle", transparency: "opaque", interactive: true,
    }, "Action"));
    expect(html).toContain('data-material-variant="pearl-ceramic"');
    expect(html).toContain('data-material-density="compact"');
    expect(html).toContain('data-material-depth="subtle"');
    expect(html).toContain('data-material-transparency="opaque"');
    expect(html).toContain('type="button"');
  });
});
