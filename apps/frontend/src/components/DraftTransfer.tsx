"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { SaveRequestSchema, type EvaluationInput, type SensitivityInput } from "@pronexia/contracts";

export type StudioMode = "ANALYSIS" | "COMPARISON" | "FEASIBILITY" | "INVERSE_PRICING" | "SENSITIVITY";

export type SensitivityDraftInput = Omit<SensitivityInput, "baseline"> & {
  baseline: Omit<SensitivityInput["baseline"], "unitCostSatang"> & {
    unitCostSatang: string | null;
  };
};
export type DraftTransferInput = Exclude<EvaluationInput, { analysisType: "SENSITIVITY" }> | SensitivityDraftInput;

type SaveIntent = (typeof SaveRequestSchema)["_output"];
export type PendingSave = { intent: SaveIntent; status: "SAVING" | "UNKNOWN" };
export type SaveOutcome =
  | { status: "SAVED"; sourceRequestId: string; recordId: string }
  | { status: "FAILED"; sourceRequestId: string; message: string }
  | { status: "UNKNOWN"; sourceRequestId: string; message: string };

interface DraftTransferValue {
  pendingInput: DraftTransferInput | null;
  transferInput: (input: DraftTransferInput) => void;
  transferRevision: number;
  draftDirty: boolean;
  setDraftDirty: (dirty: boolean) => void;
  pendingSave: PendingSave | null;
  setPendingSave: (pending: PendingSave | null) => void;
  lastSaveOutcome: SaveOutcome | null;
  setLastSaveOutcome: (outcome: SaveOutcome | null) => void;
  activeMode: StudioMode;
  setActiveMode: (mode: StudioMode) => void;
  getRetainedPanel: <T>(mode: StudioMode) => T | undefined;
  setRetainedPanel: <T>(mode: StudioMode, snapshot: T, expectedRevision: number) => void;
}

const DraftTransferContext = createContext<DraftTransferValue | null>(null);

export function DraftTransferProvider({ children }: { children: React.ReactNode }) {
  const [pendingInput, setPendingInput] = useState<DraftTransferInput | null>(null);
  const [transferRevision, setTransferRevision] = useState(0);
  const transferRevisionRef = useRef(0);
  const [draftDirty, setDraftDirty] = useState(false);
  const [pendingSave, setPendingSave] = useState<PendingSave | null>(null);
  const [lastSaveOutcome, setLastSaveOutcome] = useState<SaveOutcome | null>(null);
  const [activeMode, setActiveMode] = useState<StudioMode>("ANALYSIS");
  const retainedPanelsRef = useRef<Partial<Record<StudioMode, unknown>>>({});

  const getRetainedPanel = useCallback(<T,>(mode: StudioMode): T | undefined => {
    return retainedPanelsRef.current[mode] as T | undefined;
  }, []);

  const setRetainedPanel = useCallback(<T,>(mode: StudioMode, snapshot: T, expectedRevision: number) => {
    if (expectedRevision !== transferRevisionRef.current) return;
    retainedPanelsRef.current[mode] = snapshot;
  }, []);

  const transferInput = useCallback((input: DraftTransferInput) => {
    transferRevisionRef.current += 1;
    retainedPanelsRef.current = {};
    setLastSaveOutcome(null);
    setActiveMode(input.analysisType);
    setPendingInput(input);
    setDraftDirty(false);
    setTransferRevision(transferRevisionRef.current);
  }, []);

  const value = useMemo(
    () => ({
      pendingInput,
      transferInput,
      transferRevision,
      draftDirty,
      setDraftDirty,
      pendingSave,
      setPendingSave,
      lastSaveOutcome,
      setLastSaveOutcome,
      activeMode,
      setActiveMode,
      getRetainedPanel,
      setRetainedPanel,
    }),
    [pendingInput, transferInput, transferRevision, draftDirty, pendingSave, lastSaveOutcome, activeMode, getRetainedPanel, setRetainedPanel],
  );
  return <DraftTransferContext.Provider value={value}>{children}</DraftTransferContext.Provider>;
}

export function useDraftTransfer() {
  const value = useContext(DraftTransferContext);
  if (!value) throw new Error("DraftTransferProvider is missing");
  return value;
}
