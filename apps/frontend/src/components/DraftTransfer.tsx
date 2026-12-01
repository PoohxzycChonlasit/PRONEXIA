"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { SaveRequestSchema, type EvaluationInput, type SensitivityInput } from "@pronexia/contracts";

export type SensitivityDraftInput = Omit<SensitivityInput, "baseline"> & {
  baseline: Omit<SensitivityInput["baseline"], "unitCostSatang"> & {
    unitCostSatang: string | null;
  };
};
export type DraftTransferInput = Exclude<EvaluationInput, { analysisType: "SENSITIVITY" }> | SensitivityDraftInput;

type SaveIntent = (typeof SaveRequestSchema)["_output"];
export type PendingSave = { intent: SaveIntent; status: "SAVING" | "UNKNOWN" };

interface DraftTransferValue {
  pendingInput: DraftTransferInput | null;
  transferInput: (input: DraftTransferInput) => void;
  transferRevision: number;
  draftDirty: boolean;
  setDraftDirty: (dirty: boolean) => void;
  pendingSave: PendingSave | null;
  setPendingSave: (pending: PendingSave | null) => void;
}

const DraftTransferContext = createContext<DraftTransferValue | null>(null);

export function DraftTransferProvider({ children }: { children: React.ReactNode }) {
  const [pendingInput, setPendingInput] = useState<DraftTransferInput | null>(null);
  const [transferRevision, setTransferRevision] = useState(0);
  const [draftDirty, setDraftDirty] = useState(false);
  const [pendingSave, setPendingSave] = useState<PendingSave | null>(null);
  function transferInput(input: DraftTransferInput) {
    setPendingInput(input);
    setDraftDirty(false);
    setTransferRevision((revision) => revision + 1);
  }
  const value = useMemo(() => ({ pendingInput, transferInput, transferRevision, draftDirty, setDraftDirty, pendingSave, setPendingSave }), [pendingInput, transferRevision, draftDirty, pendingSave]);
  return <DraftTransferContext.Provider value={value}>{children}</DraftTransferContext.Provider>;
}

export function useDraftTransfer() {
  const value = useContext(DraftTransferContext);
  if (!value) throw new Error("DraftTransferProvider is missing");
  return value;
}
