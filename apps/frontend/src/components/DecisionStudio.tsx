"use client";

import { useEffect, useRef } from "react";
import { ComparisonPanel } from "./ComparisonPanel";
import { FeasibilityPanel } from "./FeasibilityPanel";
import { InversePricingPanel } from "./InversePricingPanel";
import { SensitivityPanel } from "./SensitivityPanel";
import { useDraftTransfer, type StudioMode } from "./DraftTransfer";
import { DsButton } from "../ui";
import { ProductCatalogPicker } from "../features/decision-lab/components/ProductCatalogPicker";
import { AnalysisPanel } from "../features/decision-lab/components/AnalysisPanel";
import { useAppLocale } from "../lib/app-locale";

const MODE_TABS: readonly [StudioMode, string, string][] = [
  ["ANALYSIS", "วิเคราะห์การเงิน", "Financial Analysis"],
  ["COMPARISON", "เปรียบเทียบทางเลือก", "Comparison"],
  ["FEASIBILITY", "ประเมินเป้าหมาย", "Feasibility"],
  ["INVERSE_PRICING", "หาราคาตามเป้ากำไร", "Inverse Pricing"],
  ["SENSITIVITY", "วิเคราะห์ความอ่อนไหว", "Sensitivity"],
];

export function DecisionStudio() {
  const { pendingInput, pendingSave, setDraftDirty, activeMode: mode, setActiveMode: setMode } = useDraftTransfer();
  const { isTh } = useAppLocale();
  const bodyRef = useRef<HTMLDivElement>(null);
  const saveInFlight = pendingSave?.status === "SAVING";
  const reusedInput = pendingInput;

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [mode]);

  return (
    <main
      data-testid="decision-studio-main"
      className="mx-auto flex w-full max-w-[1680px] flex-col px-2.5 py-1.5 sm:px-4 sm:py-2"
    >
      <header className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-[var(--px-border)] pb-1.5">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="text-sm font-semibold tracking-tight text-[var(--px-ink)] sm:text-base">
            {isTh ? "วิเคราะห์และจำลองทางเลือก" : "Decision Lab & Scenario Modeling"}
          </h1>
          <nav className="flex flex-nowrap gap-1 overflow-x-auto pb-0.5 sm:flex-wrap sm:pb-0" aria-label={isTh ? "โหมดวิเคราะห์" : "Analysis modes"}>
            {MODE_TABS.map(([key, labelTh, labelEn]) => (
              <DsButton
                key={key}
                type="button"
                size="sm"
                disabled={saveInFlight}
                variant={mode === key ? "selected" : "secondary"}
                aria-pressed={mode === key}
                onClick={() => {
                  if (mode !== key) {
                    setDraftDirty(true);
                  }
                  setMode(key);
                }}
                className="min-h-11 shrink-0 rounded px-2 py-0.5 text-xs sm:min-h-7"
              >
                {isTh ? labelTh : labelEn}
              </DsButton>
            ))}
          </nav>
        </div>
        <ProductCatalogPicker activeMode={mode} disabled={saveInFlight} />
      </header>

      <div ref={bodyRef} data-testid="decision-studio-body" className="min-w-0">
        {mode === "COMPARISON" && (
          <ComparisonPanel active initialInput={reusedInput?.analysisType === "COMPARISON" ? reusedInput : undefined} />
        )}
        {mode === "FEASIBILITY" && (
          <FeasibilityPanel active initialInput={reusedInput?.analysisType === "FEASIBILITY" ? reusedInput : undefined} />
        )}
        {mode === "INVERSE_PRICING" && (
          <InversePricingPanel active initialInput={reusedInput?.analysisType === "INVERSE_PRICING" ? reusedInput : undefined} />
        )}
        {mode === "SENSITIVITY" && (
          <SensitivityPanel
            key={reusedInput?.analysisType === "SENSITIVITY" ? JSON.stringify(reusedInput) : "default"}
            active
            initialInput={reusedInput?.analysisType === "SENSITIVITY" ? reusedInput : undefined}
          />
        )}
        {mode === "ANALYSIS" && (
          <AnalysisPanel active initialInput={reusedInput?.analysisType === "ANALYSIS" ? reusedInput : undefined} />
        )}
      </div>
    </main>
  );
}
