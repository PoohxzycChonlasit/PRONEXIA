import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DsButton, DsInput } from "./primitives";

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
    expect(html).toContain("bg-[var(--px-surface-raised)]");
    expect(html).toContain("mt-1 min-h-11 rounded-lg py-2.5");
    expect(html).toContain("border-[var(--px-control-border)]");
  });
});

describe("DsButton danger contrast", () => {
  it("uses the accessible negative text variant over the tinted danger surface", () => {
    const html = renderToStaticMarkup(createElement(DsButton, { variant: "danger" }, "Delete"));

    expect(html).toContain("bg-[var(--px-danger-surface)]");
    expect(html).toContain("text-[var(--px-negative-text)]");
    expect(html).toContain("border-[var(--px-negative)]");
    expect(html).not.toContain("text-[var(--px-on-negative)]");
  });
});
