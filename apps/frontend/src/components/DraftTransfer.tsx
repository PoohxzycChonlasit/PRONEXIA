"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { SaveRequestSchema, type EvaluationInput } from "@pronexia/contracts";

type SaveIntent = (typeof SaveRequestSchema)["_output"];
export type PendingSave = { intent: SaveIntent; status: "SAVING" | "UNKNOWN" };

interface DraftTransferValue {
  pendingInput: EvaluationInput | null;
  transferInput: (input: EvaluationInput) => void;
  transferRevision: number;
  draftDirty: boolean;
  setDraftDirty: (dirty: boolean) => void;
  pendingSave: PendingSave | null;
  setPendingSave: (pending: PendingSave | null) => void;
}

const DraftTransferContext = createContext<DraftTransferValue | null>(null);

export function DraftTransferProvider({ children }: { children: React.ReactNode }) {
  const [pendingInput, setPendingInput] = useState<EvaluationInput | null>(null);
  const [transferRevision, setTransferRevision] = useState(0);
  const [draftDirty, setDraftDirty] = useState(false);
  const [pendingSave, setPendingSave] = useState<PendingSave | null>(null);
  function transferInput(input: EvaluationInput) {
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
