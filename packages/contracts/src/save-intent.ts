import type { ExperimentRecord, SaveRequest } from "./schemas.js";

function canonicalJsonValue(value: unknown): string {
  if (value === null) return "null";
  if (typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number" && Number.isFinite(value)) return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(canonicalJsonValue).join(",") + "]";
  if (typeof value === "object") {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError("Canonical JSON only supports plain objects");
    }
    const entries = Object.entries(value as Record<string, unknown>).sort(([left], [right]) =>
      left < right ? -1 : left > right ? 1 : 0,
    );
    return "{" + entries.map(([key, item]) => JSON.stringify(key) + ":" + canonicalJsonValue(item)).join(",") + "}";
  }
  throw new TypeError("Canonical JSON only supports JSON values");
}

export function canonicalJson(value: unknown): string {
  return canonicalJsonValue(value);
}

export function canonicalJsonEqual(left: unknown, right: unknown): boolean {
  return canonicalJson(left) === canonicalJson(right);
}

function saveIntentProjection(intent: SaveRequest) {
  return {
    saveRequestId: intent.saveRequestId,
    title: intent.title,
    modelVersion: intent.evaluation.modelVersion,
    schemaVersion: intent.evaluation.schemaVersion,
    analysisType: intent.evaluation.inputSnapshot.analysisType,
    inputSnapshot: intent.evaluation.inputSnapshot,
    resultSnapshot: intent.evaluation.resultSnapshot,
  };
}

function recordIntentProjection(record: ExperimentRecord) {
  return {
    saveRequestId: record.saveRequestId,
    title: record.title,
    modelVersion: record.modelVersion,
    schemaVersion: record.schemaVersion,
    analysisType: record.analysisType,
    inputSnapshot: record.inputSnapshot,
    resultSnapshot: record.resultSnapshot,
  };
}

/**
 * Compares already validated save intent and record snapshots. evaluation.requestId
 * tracks the frontend evaluation lifecycle and is intentionally not persisted.
 */
export function saveIntentMatchesRecord(intent: SaveRequest, record: ExperimentRecord): boolean {
  return canonicalJsonEqual(saveIntentProjection(intent), recordIntentProjection(record));
}
