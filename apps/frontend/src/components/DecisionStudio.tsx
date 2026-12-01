"use client";

import { useState } from "react";
import { ComparisonPanel } from "./ComparisonPanel";
import { FeasibilityPanel } from "./FeasibilityPanel";
import { InversePricingPanel } from "./InversePricingPanel";
import { SensitivityPanel } from "./SensitivityPanel";
import { useDraftTransfer } from "./DraftTransfer";
import { DsButton } from "../ui";
import { ProductCatalogPicker } from "../features/decision-lab/components/ProductCatalogPicker";
import { AnalysisPanel } from "../features/decision-lab/components/AnalysisPanel";

type StudioMode = "ANALYSIS" | "COMPARISON" | "FEASIBILITY" | "INVERSE_PRICING" | "SENSITIVITY";

const MODE_TABS: readonly [StudioMode, string][] = [
  ["ANALYSIS", "วิเคราะห์การเงิน"],
  ["COMPARISON", "เปรียบเทียบทางเลือก"],
  ["FEASIBILITY", "ประเมินเป้าหมาย"],
  ["INVERSE_PRICING", "หาราคาตามเป้ากำไร"],
  ["SENSITIVITY", "วิเคราะห์ความอ่อนไหว"],
];

export function DecisionStudio({ hidden = false }: { hidden?: boolean }) {
  const { pendingInput, pendingSave, setDraftDirty } = useDraftTransfer();
  const saveInFlight = pendingSave?.status === "SAVING";
  const reusedInput = pendingInput;
  const [mode, setMode] = useState<StudioMode>(() => pendingInput?.analysisType ?? "ANALYSIS");

  return (
    <main hidden={hidden} className="mx-auto w-full max-w-screen-2xl px-4 py-7 sm:px-6 lg:px-8">
      <header className="mb-6 border-b border-[var(--px-border)] pb-5">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--px-forest)]">WORKSPACE / DECISION LAB</p>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--px-ink)] sm:text-4xl">วิเคราะห์และจำลองทางเลือก</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--px-muted)]">
          วิเคราะห์และจำลองทางเลือกเป็นเงินบาทก่อนภาษี จำนวนขายที่สมมติใช้เพื่อทดลอง ไม่ใช่การพยากรณ์ยอดขาย
        </p>
        <nav className="mt-5 flex flex-wrap gap-2" aria-label="โหมดวิเคราะห์">
          {MODE_TABS.map(([key, label]) => (
            <DsButton
              key={key}
              type="button"
              disabled={saveInFlight}
              variant={mode === key ? "citron" : "secondary"}
              aria-pressed={mode === key}
              onClick={() => {
                if (mode !== key) {
                  setDraftDirty(true);
                }
                setMode(key);
              }}
              className="min-h-11 rounded-lg px-4 py-2"
            >
              {label}
            </DsButton>
          ))}
        </nav>
        <div className="mt-3">
          <ProductCatalogPicker activeMode={mode} disabled={saveInFlight} />
        </div>
      </header>

      <div hidden={mode !== "COMPARISON"}>
        <ComparisonPanel active={mode === "COMPARISON"} initialInput={reusedInput?.analysisType === "COMPARISON" ? reusedInput : undefined} />
      </div>
      <div hidden={mode !== "FEASIBILITY"}>
        <FeasibilityPanel active={mode === "FEASIBILITY"} initialInput={reusedInput?.analysisType === "FEASIBILITY" ? reusedInput : undefined} />
      </div>
      <div hidden={mode !== "INVERSE_PRICING"}>
        <InversePricingPanel active={mode === "INVERSE_PRICING"} initialInput={reusedInput?.analysisType === "INVERSE_PRICING" ? reusedInput : undefined} />
      </div>
      <div hidden={mode !== "SENSITIVITY"}>
        <SensitivityPanel
          key={reusedInput?.analysisType === "SENSITIVITY" ? JSON.stringify(reusedInput) : "default"}
          active={mode === "SENSITIVITY"}
          initialInput={reusedInput?.analysisType === "SENSITIVITY" ? reusedInput : undefined}
        />
      </div>
      <div hidden={mode !== "ANALYSIS"}>
        <AnalysisPanel active={mode === "ANALYSIS"} initialInput={reusedInput?.analysisType === "ANALYSIS" ? reusedInput : undefined} />
      </div>
    </main>
  );
}
