"use client";

import { useState } from "react";
import { DsBadge, DsButton, DsInput, DsKpiCard, DsSelect } from "./primitives";

const FOUNDATION_SWATCHES = [
  { name: "Graphite", hex: "#181A1F", role: "Primary ink, headers, primary CTA" },
  { name: "Citron", hex: "#D9F94A", role: "Highlight action, active accent" },
  { name: "Canvas", hex: "#F7F8F5", role: "App background surface" },
  { name: "Forest", hex: "#143326", role: "Deep brand anchor, focus ring" },
];

const METRIC_ACCENTS = [
  { name: "Revenue (Blue)", hex: "#2563EB", tone: "blue" as const },
  { name: "Gross Profit (Green)", hex: "#059669", tone: "green" as const },
  { name: "COGS / Cost (Orange)", hex: "#D97706", tone: "orange" as const },
  { name: "Margin / Ratio (Violet)", hex: "#7C3AED", tone: "violet" as const },
];

export function DesignSystemShowcase() {
  const [activeTab, setActiveTab] = useState<"tokens" | "components" | "studio">("tokens");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [costUnknown, setCostUnknown] = useState(false);
  const [samplePrice, setSamplePrice] = useState("2,000");
  const [sampleMode, setSampleMode] = useState("ANALYSIS");

  return (
    <div className="min-h-screen bg-[#F7F8F5] text-[#181A1F]">
      {/* 5. Navigation & Layout */}
      <header className="border-b border-[#D5D8D0] bg-[#181A1F] text-[#F7F8F5]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-[#D9F94A] text-xs font-bold text-[#143326]">
              PX
            </span>
            <div>
              <h1 className="text-base font-semibold tracking-tight">PRONEXIA Design System</h1>
              <p className="text-xs text-[#A5AAB5]">Graphite · Citron · Canvas · Forest</p>
            </div>
          </div>
          <nav className="flex items-center gap-2" aria-label="Design system sections">
            {(
              [
                ["tokens", "1–2. Tokens & Type"],
                ["components", "3–8. Components & States"],
                ["studio", "9–10. Responsive & Studio"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeTab === key ? "bg-[#D9F94A] text-[#143326]" : "text-[#D5D8D0] hover:bg-[#2A2D34]"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-6">
        {activeTab === "tokens" && (
          <>
            {/* 1. Color Palettes & Semantic Tokens */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">1. Color Palettes &amp; Semantic Tokens</h2>
                <DsBadge tone="forest">Foundation</DsBadge>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {FOUNDATION_SWATCHES.map((s) => (
                  <div key={s.name} className="overflow-hidden rounded-lg border border-[#D5D8D0] bg-white">
                    <div className="h-14 w-full border-b border-[#D5D8D0]" style={{ backgroundColor: s.hex }} />
                    <div className="p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{s.name}</span>
                        <code className="text-xs text-[#686D78]">{s.hex}</code>
                      </div>
                      <p className="mt-1 text-xs text-[#686D78]">{s.role}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {METRIC_ACCENTS.map((m) => (
                  <div key={m.name} className="flex items-center justify-between rounded-lg border border-[#D5D8D0] bg-white p-3">
                    <div>
                      <p className="text-xs font-semibold">{m.name}</p>
                      <code className="text-xs text-[#686D78]">{m.hex}</code>
                    </div>
                    <DsBadge tone={m.tone}>Metric</DsBadge>
                  </div>
                ))}
              </div>
            </section>

            {/* 2. Typography & Spacing Scales */}
            <section className="space-y-3 rounded-lg border border-[#D5D8D0] bg-white p-5">
              <h2 className="text-lg font-semibold">2. Typography &amp; Spacing Scales</h2>
              <div className="space-y-2 border-b border-[#EAECE6] pb-4">
                <p className="text-2xl font-semibold tracking-tight">Display / H1 — Plus Jakarta Sans &amp; Anuphan</p>
                <p className="text-lg font-semibold">Section Heading / H2 — Compact SaaS Hierarchy</p>
                <p className="text-sm text-[#4A4E58]">Body / Default (14px) — Clear, high-contrast retail decision copy.</p>
                <p className="text-xs text-[#686D78]">Caption / Micro (12px) — Limitations, units, and exact ratios.</p>
              </div>
              <div className="flex flex-wrap items-end gap-4 pt-2">
                {[4, 8, 12, 16, 24, 32].map((px) => (
                  <div key={px} className="flex flex-col items-center gap-1">
                    <div className="rounded bg-[#143326]" style={{ width: px, height: px }} />
                    <span className="text-xs text-[#686D78]">{px}px</span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {activeTab === "components" && (
          <>
            {/* 3. Buttons, Inputs, Selects & Checkboxes */}
            <section className="grid gap-6 md:grid-cols-2">
              <div className="space-y-4 rounded-lg border border-[#D5D8D0] bg-white p-5">
                <h2 className="text-lg font-semibold">3. Buttons &amp; Form Controls</h2>
                <div className="flex flex-wrap gap-2">
                  <DsButton variant="primary">Primary</DsButton>
                  <DsButton variant="citron">Citron CTA</DsButton>
                  <DsButton variant="secondary">Secondary</DsButton>
                  <DsButton variant="ghost">Ghost</DsButton>
                  <DsButton variant="danger">Danger</DsButton>
                  <DsButton disabled>Disabled</DsButton>
                </div>
                <DsInput
                  id="ds-price"
                  label="Unit Selling Price (THB)"
                  value={samplePrice}
                  onChange={(e) => setSamplePrice(e.target.value)}
                  hint="Exact 2-decimal THB input"
                />
                <DsSelect id="ds-mode" label="Simulation Mode" value={sampleMode} onChange={(e) => setSampleMode(e.target.value)}>
                  <option value="ANALYSIS">Financial Analysis</option>
                  <option value="COMPARISON">Scenario Comparison</option>
                  <option value="FEASIBILITY">Target Feasibility</option>
                </DsSelect>
                <label className="flex items-center gap-2 text-sm text-[#2A2D34]">
                  <input type="checkbox" checked={costUnknown} onChange={(e) => setCostUnknown(e.target.checked)} />
                  Unit cost unknown (distinguish unknown from zero)
                </label>
              </div>

              {/* 4. Tabs, Dialogs, Tooltips & Badges */}
              <div className="space-y-4 rounded-lg border border-[#D5D8D0] bg-white p-5">
                <h2 className="text-lg font-semibold">4. Badges, Tooltips &amp; Dialog</h2>
                <div className="flex flex-wrap gap-2">
                  <DsBadge tone="neutral">Neutral</DsBadge>
                  <DsBadge tone="citron">Synthetic Demo</DsBadge>
                  <DsBadge tone="forest">Verified</DsBadge>
                  <DsBadge tone="green">Feasible</DsBadge>
                  <DsBadge tone="orange">Partial</DsBadge>
                  <DsBadge tone="danger">Infeasible</DsBadge>
                </div>
                <div className="flex items-center gap-3">
                  <DsButton variant="secondary" onClick={() => setDialogOpen(true)}>
                    Open Confirmation Dialog
                  </DsButton>
                  <span
                    title="Gross profit excludes operating expenses and VAT."
                    className="cursor-help border-b border-dashed border-[#686D78] text-xs text-[#4A4E58]"
                  >
                    Hover for Tooltip
                  </span>
                </div>
                {dialogOpen && (
                  <div role="dialog" aria-modal="true" className="rounded-lg border border-[#181A1F] bg-[#F7F8F5] p-4 shadow-md">
                    <p className="text-sm font-semibold">Interactive Dialog Preview</p>
                    <p className="mt-1 text-xs text-[#4A4E58]">Accessible modal container for confirmed actions.</p>
                    <div className="mt-3 flex justify-end gap-2">
                      <DsButton variant="secondary" onClick={() => setDialogOpen(false)}>Close</DsButton>
                    </div>
                  </div>
                )}

                {/* 8. Loading, Empty, Error & Disabled States */}
                <h3 className="pt-2 text-sm font-semibold">8. System States</h3>
                <div className="space-y-2 text-xs">
                  <div className="animate-pulse rounded border border-[#D5D8D0] bg-[#EAECE6] p-2.5 text-[#4A4E58]">
                    Loading state — Evaluating deterministic model...
                  </div>
                  <div className="rounded border border-dashed border-[#D5D8D0] p-2.5 text-[#686D78]">
                    Empty state — Enter inputs or load a synthetic demo.
                  </div>
                  <div role="alert" className="rounded border border-red-200 bg-red-50 p-2.5 text-red-800">
                    Error state — Invalid precision: at most 2 decimal places allowed.
                  </div>
                </div>
              </div>
            </section>

            {/* 6. Tables, Charts & KPI Cards */}
            <section className="space-y-3 rounded-lg border border-[#D5D8D0] bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">6. KPI Cards, Table &amp; Chart (Synthetic Demo)</h2>
                <DsBadge tone="citron">Synthetic Demo</DsBadge>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <DsKpiCard label="Revenue" value="200,000.00 THB" subtext="100 units × 2,000 THB" accent="blue" />
                <DsKpiCard label="COGS" value="130,000.00 THB" subtext="100 units × 1,300 THB" accent="orange" />
                <DsKpiCard label="Gross Profit" value="70,000.00 THB" subtext="Excludes OPEX & VAT" accent="green" />
                <DsKpiCard label="Gross Margin" value="35% (7/20)" subtext="Exact rational ratio" accent="violet" />
              </div>
              <div className="space-y-1.5 pt-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="w-24 text-[#4A4E58]">Revenue</span>
                  <div className="h-3 w-full rounded bg-[#EAECE6]">
                    <div className="h-3 rounded bg-blue-600" style={{ width: "100%" }} />
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="w-24 text-[#4A4E58]">Gross Profit</span>
                  <div className="h-3 w-full rounded bg-[#EAECE6]">
                    <div className="h-3 rounded bg-emerald-600" style={{ width: "35%" }} />
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === "studio" && (
          /* 7, 9 & 10. Financial Components, Responsive Layout & Composed Decision Studio Preview */
          <section className="space-y-4 rounded-lg border border-[#D5D8D0] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAECE6] pb-3">
              <div>
                <h2 className="text-lg font-semibold">10. Composed Decision Studio Preview</h2>
                <p className="text-xs text-[#686D78]">Responsive 2-column workspace · Synthetic Apparel Demo (Cotton Hoodie)</p>
              </div>
              <DsBadge tone="citron">Synthetic Demo</DsBadge>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3 rounded-lg border border-[#D5D8D0] bg-[#F7F8F5] p-4">
                <DsInput id="prev-price" label="Unit Price (THB)" defaultValue="2000" />
                <DsInput id="prev-cost" label="Unit Cost (THB)" defaultValue="1300" />
                <DsInput id="prev-qty" label="Assumed Sales Quantity" defaultValue="100" />
                <DsButton variant="citron" className="w-full">Evaluate Scenario</DsButton>
              </div>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <DsKpiCard label="Revenue" value="200,000.00 THB" accent="blue" />
                  <DsKpiCard label="Gross Profit" value="70,000.00 THB" accent="green" />
                </div>
                <div className="rounded-lg border border-[#D5D8D0] bg-[#F7F8F5] p-3 text-xs text-[#4A4E58]">
                  <p className="font-semibold text-[#181A1F]">7. Simulation Assumptions</p>
                  <p className="mt-1">Assumed sales quantity is a deterministic input, not a demand forecast.</p>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
