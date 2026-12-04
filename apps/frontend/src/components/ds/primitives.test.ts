import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DsInput } from "./primitives";

describe("DsInput density", () => {
  it("keeps the default compact control styling", () => {
    const html = renderToStaticMarkup(
      createElement(DsInput, { id: "compact", label: "Compact field", type: "text" }),
    );

    expect(html).toContain("md:h-8");
    expect(html).not.toContain("min-h-11");
  });

  it("applies the shared comfortable control styling and keeps the field label", () => {
    const html = renderToStaticMarkup(
      createElement(DsInput, { id: "comfortable", label: "Comfortable field", type: "text", density: "comfortable" }),
    );

    expect(html).toContain('for="comfortable"');
    expect(html).toContain("min-h-11 rounded-lg bg-[var(--px-surface-raised)] py-2.5");
  });
});
