import { Injectable } from "@nestjs/common";
import {
  CURRENT_MODEL_VERSION,
  LEGACY_MODEL_VERSION,
  EvaluationInputSchema,
  EvaluationResultSchema,
  ExperimentDetailResponseSchema,
  ExperimentIdSchema,
  ExperimentSummarySchema,
  HistoryQuerySchema,
  HistoryResponseSchema,
  SaveRequestSchema,
  type ExperimentRecord,
  type HistoryResponse,
  type SaveRequest,
} from "@pronexia/contracts";
import { Prisma, type ExperimentRun } from "../../generated/prisma/client.js";
import { canonicalize, evaluate } from "../engine/simulation.js";
import { DatabaseService } from "../database/database.service.js";
import { ApiFault } from "./api-fault.js";

const SCHEMA_VERSION = 1;
const CURSOR_VERSION = 1;

type PageCursor = { version: 1; createdAt: string; id: string };

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function saveIntent(request: SaveRequest): string {
  return canonicalize({
    title: request.title,
    modelVersion: request.evaluation.modelVersion,
    schemaVersion: request.evaluation.schemaVersion,
    inputSnapshot: request.evaluation.inputSnapshot,
  });
}

function encodeCursor(record: Pick<ExperimentRun, "createdAt" | "id">): string {
  const payload: PageCursor = {
    version: CURSOR_VERSION,
    createdAt: record.createdAt.toISOString(),
    id: record.id,
  };
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function decodeCursor(value: string): PageCursor {
  try {
    const json = Buffer.from(value, "base64url").toString("utf8");
    if (Buffer.from(json, "utf8").toString("base64url") !== value) throw new Error("non-canonical");
    const parsed: unknown = JSON.parse(json);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error("shape");
    const cursor = parsed as Record<string, unknown>;
    if (
      Object.keys(cursor).sort().join(",") !== "createdAt,id,version" ||
      cursor.version !== CURSOR_VERSION ||
      typeof cursor.createdAt !== "string" ||
      !Number.isFinite(Date.parse(cursor.createdAt)) ||
      new Date(cursor.createdAt).toISOString() !== cursor.createdAt ||
      !ExperimentIdSchema.safeParse(cursor.id).success
    ) throw new Error("shape");
    return cursor as PageCursor;
  } catch {
    throw new ApiFault(400, "INVALID_CURSOR", "History cursor is invalid");
  }
}

function jsonSnapshot(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

@Injectable()
export class ExperimentsService {
  constructor(private readonly database: DatabaseService) {}

  private get prisma() {
    try {
      return this.database.requireClient();
    } catch {
      throw new ApiFault(503, "DATABASE_UNAVAILABLE", "Saved analyses are temporarily unavailable");
    }
  }

  private async readRecord(row: ExperimentRun): Promise<ExperimentRecord> {
    if ((row.modelVersion !== CURRENT_MODEL_VERSION && row.modelVersion !== LEGACY_MODEL_VERSION) || row.schemaVersion !== SCHEMA_VERSION) {
      throw new ApiFault(409, "UNSUPPORTED_SNAPSHOT_VERSION", "This saved analysis version is not supported");
    }
    const input = EvaluationInputSchema.safeParse(row.inputSnapshot);
    const result = EvaluationResultSchema.safeParse(row.resultSnapshot);
    if (!input.success || !result.success) {
      throw new ApiFault(500, "INVALID_STORED_SNAPSHOT", "The saved analysis could not be read safely");
    }
    const record = ExperimentDetailResponseSchema.safeParse({
      id: row.id,
      saveRequestId: row.saveRequestId,
      title: row.title,
      analysisType: row.analysisType,
      modelVersion: row.modelVersion,
      schemaVersion: row.schemaVersion,
      inputSnapshot: input.data,
      resultSnapshot: result.data,
      createdAt: row.createdAt.toISOString(),
    });
    if (!record.success) {
      throw new ApiFault(500, "INVALID_STORED_SNAPSHOT", "The saved analysis could not be read safely");
    }
    return record.data;
  }

  private async replayOrConflict(row: ExperimentRun, request: SaveRequest, intent: string) {
    const record = await this.readRecord(row);
    const storedIntent = canonicalize({
      title: record.title,
      modelVersion: record.modelVersion,
      schemaVersion: record.schemaVersion,
      inputSnapshot: record.inputSnapshot,
    });
    if (storedIntent !== intent) {
      throw new ApiFault(409, "SAVE_REQUEST_CONFLICT", "This save request ID was used for a different analysis", request.saveRequestId);
    }
    return { record, replayed: true };
  }

  async save(untrustedRequest: unknown) {
    const parsed = SaveRequestSchema.safeParse(untrustedRequest);
    if (!parsed.success) {
      const requestId =
        typeof untrustedRequest === "object" && untrustedRequest !== null &&
        "saveRequestId" in untrustedRequest &&
        typeof (untrustedRequest as { saveRequestId?: unknown }).saveRequestId === "string" &&
        SaveRequestSchema.shape.saveRequestId.safeParse((untrustedRequest as { saveRequestId: string }).saveRequestId).success
          ? (untrustedRequest as { saveRequestId: string }).saveRequestId
          : undefined;
      const fault = new ApiFault(
        400,
        "VALIDATION_ERROR",
        "Invalid save request",
        requestId,
        parsed.error.issues.slice(0, 10).map((issue) => ({
          field: issue.path.map(String).join(".").slice(0, 100) || "body",
          reason: "Invalid value",
        })),
      );
      throw fault;
    }

    const request = parsed.data;
    const authoritativeResult = request.evaluation.modelVersion === CURRENT_MODEL_VERSION
      ? EvaluationResultSchema.parse(evaluate(request.evaluation.inputSnapshot))
      : null;
    if (authoritativeResult?.analysisType === "FEASIBILITY" && authoritativeResult.status === "NOT_EVALUATED") {
      throw new ApiFault(422, "ANALYSIS_NOT_SAVEABLE", "Choose a feasibility target before saving", request.saveRequestId);
    }
    const intent = saveIntent(request);
    const prisma = this.prisma;

    try {
      const existing = await prisma.experimentRun.findUnique({ where: { saveRequestId: request.saveRequestId } });
      if (existing) return await this.replayOrConflict(existing, request, intent);
      if (authoritativeResult === null) {
        throw new ApiFault(409, "STALE_MODEL_VERSION", "Reevaluate with the current model before saving", request.saveRequestId);
      }

      const created = await prisma.experimentRun.create({
        data: {
          saveRequestId: request.saveRequestId,
          title: request.title,
          analysisType: request.evaluation.inputSnapshot.analysisType,
          modelVersion: CURRENT_MODEL_VERSION,
          schemaVersion: SCHEMA_VERSION,
          inputSnapshot: jsonSnapshot(request.evaluation.inputSnapshot),
          resultSnapshot: jsonSnapshot(authoritativeResult),
        },
      });
      return { record: await this.readRecord(created), replayed: false };
    } catch (error) {
      if (error instanceof ApiFault) throw error;
      if (isUniqueViolation(error)) {
        try {
          const concurrentWinner = await prisma.experimentRun.findUnique({ where: { saveRequestId: request.saveRequestId } });
          if (concurrentWinner) return await this.replayOrConflict(concurrentWinner, request, intent);
        } catch (readError) {
          if (readError instanceof ApiFault) throw readError;
        }
      }
      throw new ApiFault(503, "DATABASE_UNAVAILABLE", "The save could not be confirmed; retry with the same save request ID", request.saveRequestId);
    }
  }

  async history(untrustedQuery: unknown): Promise<HistoryResponse> {
    const parsed = HistoryQuerySchema.safeParse(untrustedQuery);
    if (!parsed.success) {
      throw new ApiFault(400, "VALIDATION_ERROR", "Invalid history query");
    }
    const { limit, cursor: cursorValue } = parsed.data;
    const cursor = cursorValue === undefined ? undefined : decodeCursor(cursorValue);
    const prisma = this.prisma;
    try {
      const rows = await prisma.experimentRun.findMany({
        where: cursor ? {
          OR: [
            { createdAt: { lt: new Date(cursor.createdAt) } },
            { createdAt: new Date(cursor.createdAt), id: { lt: cursor.id } },
          ],
        } : undefined,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: limit + 1,
      });
      const hasMore = rows.length > limit;
      const visible = hasMore ? rows.slice(0, limit) : rows;
      const items = visible.map((row) => ExperimentSummarySchema.parse({
        id: row.id,
        saveRequestId: row.saveRequestId,
        title: row.title,
        analysisType: row.analysisType,
        modelVersion: row.modelVersion,
        schemaVersion: row.schemaVersion,
        createdAt: row.createdAt.toISOString(),
      }));
      return HistoryResponseSchema.parse({
        items,
        nextCursor: hasMore && visible.length ? encodeCursor(visible[visible.length - 1]!) : null,
      });
    } catch (error) {
      if (error instanceof ApiFault) throw error;
      throw new ApiFault(503, "DATABASE_UNAVAILABLE", "History is temporarily unavailable");
    }
  }

  async detail(id: string): Promise<ExperimentRecord> {
    const parsedId = ExperimentIdSchema.safeParse(id);
    if (!parsedId.success) throw new ApiFault(400, "INVALID_EXPERIMENT_ID", "Experiment ID is invalid");
    try {
      const row = await this.prisma.experimentRun.findUnique({ where: { id: parsedId.data } });
      if (!row) throw new ApiFault(404, "EXPERIMENT_NOT_FOUND", "Saved analysis was not found");
      return await this.readRecord(row);
    } catch (error) {
      if (error instanceof ApiFault) throw error;
      throw new ApiFault(503, "DATABASE_UNAVAILABLE", "Saved analysis is temporarily unavailable");
    }
  }

  async delete(id: string): Promise<void> {
    const parsedId = ExperimentIdSchema.safeParse(id);
    if (!parsedId.success) throw new ApiFault(400, "INVALID_EXPERIMENT_ID", "Experiment ID is invalid");
    try {
      await this.prisma.experimentRun.delete({ where: { id: parsedId.data } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        throw new ApiFault(404, "EXPERIMENT_NOT_FOUND", "Saved analysis was not found");
      }
      throw new ApiFault(503, "DATABASE_UNAVAILABLE", "The saved analysis could not be deleted");
    }
  }
}
