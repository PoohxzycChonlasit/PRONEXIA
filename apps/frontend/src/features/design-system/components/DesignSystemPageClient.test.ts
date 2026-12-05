import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DesignSystemPageClient } from "./DesignSystemPageClient";

describe("Design System workbench claims", () => {
  it("describes the implemented themes and approved financial marks without claiming completeness", () => {
    const html = renderToStaticMarkup(createElement(DesignSystemPageClient));

    expect(html).toContain("Design System Workbench");
    expect(html).toContain("Workspace Light · Workspace Dark · Semantic Finance · Anuphan");
    expect(html).not.toContain("Complete Living Design System");
    expect(html).not.toContain("Dark Monochrome");
    for (const mark of ["#1FB8F9", "#F9851F", "#22C55E", "#7127F1", "#F42547"]) {
      expect(html).toContain(mark);
    }
    expect(html).not.toContain("#1E8E4A");
  });
});
