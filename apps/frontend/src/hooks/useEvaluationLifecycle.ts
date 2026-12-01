"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EvaluationEnvelopeSchema, type EvaluationEnvelope, type EvaluationInput } from "@pronexia/contracts";

export type EvaluationLifecycleState =
  | { status: "IDLE" }
  | { status: "PENDING"; requestId: string; revision: number }
  | { status: "SUCCESS"; requestId: string; revision: number; envelope: EvaluationEnvelope }
  | { status: "ERROR"; requestId: string | null; revision: number; message: string };

interface ActiveRequest {
  requestId: string;
  revision: number;
  controller: AbortController;
}

export function useEvaluationLifecycle(initialEnvelope?: EvaluationEnvelope | null) {
  const [state, setState] = useState<EvaluationLifecycleState>(() =>
    initialEnvelope
      ? { status: "SUCCESS", requestId: initialEnvelope.requestId, revision: 0, envelope: initialEnvelope }
      : { status: "IDLE" },
  );
  const draftRevisionRef = useRef<number>(0);
  const activeRequestRef = useRef<ActiveRequest | null>(null);

  const abortActive = useCallback(() => {
    if (activeRequestRef.current) {
      activeRequestRef.current.controller.abort();
      activeRequestRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      abortActive();
    };
  }, [abortActive]);

  const invalidateDraft = useCallback(() => {
    draftRevisionRef.current += 1;
    abortActive();
    setState({ status: "IDLE" });
  }, [abortActive]);

  const setValidationError = useCallback((message: string) => {
    abortActive();
    setState({
      status: "ERROR",
      requestId: null,
      revision: draftRevisionRef.current,
      message,
    });
  }, [abortActive]);

  const evaluate = useCallback(
    async (input: EvaluationInput) => {
      abortActive();
      const revision = draftRevisionRef.current;
      const requestId = crypto.randomUUID();
      const controller = new AbortController();
      activeRequestRef.current = { requestId, revision, controller };
      setState({ status: "PENDING", requestId, revision });

      const isCurrent = () =>
        activeRequestRef.current?.requestId === requestId &&
        activeRequestRef.current?.revision === revision &&
        draftRevisionRef.current === revision;

      try {
        const response = await fetch("/api/v1/decisions/evaluate", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ requestId, input }),
          signal: controller.signal,
        });

        const data: unknown = await response.json();
        if (!isCurrent()) return;

        if (!response.ok) {
          const errObj = data as { error?: { message?: string; details?: Array<{ reason?: string }> } };
          const msg = errObj?.error?.message || "Evaluation failed.";
          const detail = errObj?.error?.details?.[0]?.reason;
          activeRequestRef.current = null;
          setState({
            status: "ERROR",
            requestId,
            revision,
            message: detail ? `${msg}: ${detail}` : msg,
          });
          return;
        }

        const parsed = EvaluationEnvelopeSchema.safeParse(data);
        if (
          !parsed.success ||
          parsed.data.requestId !== requestId ||
          parsed.data.inputSnapshot.analysisType !== input.analysisType ||
          parsed.data.resultSnapshot.analysisType !== input.analysisType
        ) {
          activeRequestRef.current = null;
          setState({
            status: "ERROR",
            requestId,
            revision,
            message: "Received invalid evaluation response from server.",
          });
          return;
        }

        activeRequestRef.current = null;
        setState({ status: "SUCCESS", requestId, revision, envelope: parsed.data });
      } catch {
        if (!isCurrent()) return;
        activeRequestRef.current = null;
        setState({
          status: "ERROR",
          requestId,
          revision,
          message: "Unable to reach the evaluation gateway.",
        });
      }
    },
    [abortActive],
  );

  return {
    state,
    loading: state.status === "PENDING",
    envelope: state.status === "SUCCESS" ? state.envelope : null,
    errorMessage: state.status === "ERROR" ? state.message : null,
    invalidateDraft,
    setValidationError,
    evaluate,
  };
}
