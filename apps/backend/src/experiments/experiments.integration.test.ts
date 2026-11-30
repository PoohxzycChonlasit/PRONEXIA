import "reflect-metadata";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { NestFactory } from "@nestjs/core";
import type { INestApplication } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { Prisma } from "../../generated/prisma/client.js";
import { CURRENT_MODEL_VERSION, LEGACY_MODEL_VERSION, PREVIOUS_MODEL_VERSION, type EvaluationInput, type ExperimentRecord } from "@pronexia/contracts";
import { evaluate } from "../engine/simulation.js";
import { DatabaseService } from "../database/database.service.js";
import { verifyIsolatedTestTarget } from "../database/test-database-guard.js";
import { ApiFault } from "./api-fault.js";
import { ExperimentsService } from "./experiments.service.js";
import { AppModule } from "../app.module.js";
import type { BackendConfig } from "../config.js";

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;
const REQUIRE_DB_INTEGRATION = process.env.PRONEXIA_REQUIRE_DB_INTEGRATION === "1";
if (REQUIRE_DB_INTEGRATION && !TEST_DATABASE_URL) {
  throw new Error("Required PostgreSQL integration run has no TEST_DATABASE_URL");
}

const integration = TEST_DATABASE_URL ? describe : describe.skip;
const config: BackendConfig = {
  host: "127.0.0.1",
  port: 0,
  appOrigin: "http://127.0.0.1:3000",
  internalApiSecret: "integration-test-only-gateway-secret",
};

const baseInput = {
  analysisType: "ANALYSIS" as const,
  context: {
    currency: "THB" as const,
    taxBasis: "EX_VAT" as const,
    horizonDays: 30,
    productLabel: "Integration fixture",
    source: "MANUAL" as const,
    quantityEvidence: "ASSUMPTION" as const,
  },
  unitPriceSatang: "200000",
  unitCostSatang: "130000",
  salesQuantity: 100,
  availableStock: { units: 150, compatible: true },
} satisfies EvaluationInput;

function makeSaveRequest(options: {
  saveRequestId?: string;
  input?: EvaluationInput;
  title?: string | null;
  modelVersion?: typeof CURRENT_MODEL_VERSION | typeof PREVIOUS_MODEL_VERSION | typeof LEGACY_MODEL_VERSION;
} = {}) {
  const inputSnapshot = options.input ?? baseInput;
  return {
    saveRequestId: options.saveRequestId ?? randomUUID(),
    title: options.title === undefined ? "Integration synthetic run" : options.title,
    evaluation: {
      requestId: randomUUID(),
      modelVersion: options.modelVersion ?? CURRENT_MODEL_VERSION,
      schemaVersion: 1,
      inputSnapshot,
      resultSnapshot: evaluate(inputSnapshot),
    },
  };
}

integration("ExperimentsController (isolated real PostgreSQL)", () => {
  let app: INestApplication;
  let baseUrl: string;
  let database: DatabaseService;
  const createdRecordIds = new Set<string>();

  async function request(path: string, init: RequestInit = {}) {
    return fetch(`${baseUrl}/api/v1/experiments${path}`, {
      ...init,
      headers: {
        "content-type": "application/json",
        origin: config.appOrigin,
        "x-pronexia-internal-secret": config.internalApiSecret,
        ...init.headers,
      },
    });
  }

  async function startHttpApp() {
    app = await NestFactory.create(AppModule.register(config), { abortOnError: false });
    await app.listen(0, "127.0.0.1");
    const address = app.getHttpServer().address();
    if (typeof address !== "object" || address === null) throw new Error("Integration server did not bind a TCP port");
    config.port = address.port;
    baseUrl = `http://127.0.0.1:${address.port}`;
    database = app.get(DatabaseService);
  }

  async function save(input: ReturnType<typeof makeSaveRequest>): Promise<{ response: Response; record: ExperimentRecord | null }> {
    const response = await request("", { method: "POST", body: JSON.stringify(input) });
    if (response.status === 200 || response.status === 201) {
      const record = await response.json() as ExperimentRecord;
      createdRecordIds.add(record.id);
      return { response, record };
    }
    return { response, record: null };
  }

  function dbJson(value: object): Prisma.InputJsonValue {
    return value as Prisma.InputJsonObject;
  }

  async function insertSyntheticRecord(overrides: {
    saveRequestId?: string;
    createdAt?: Date;
    schemaVersion?: number;
    modelVersion?: typeof PREVIOUS_MODEL_VERSION | typeof LEGACY_MODEL_VERSION;
    inputSnapshot?: object;
    resultSnapshot?: object;
  } = {}): Promise<string> {
    const id = randomUUID();
    const inputSnapshot = baseInput;
    const resultSnapshot = evaluate(inputSnapshot);
    await database.requireClient().experimentRun.create({
      data: {
        id,
        saveRequestId: overrides.saveRequestId ?? randomUUID(),
        title: "Database-only synthetic fixture",
        analysisType: "ANALYSIS",
        modelVersion: overrides.modelVersion ?? LEGACY_MODEL_VERSION,
        schemaVersion: 1,
        inputSnapshot: dbJson(overrides.inputSnapshot ?? inputSnapshot),
        resultSnapshot: dbJson(overrides.resultSnapshot ?? resultSnapshot),
        ...(overrides.createdAt ? { createdAt: overrides.createdAt } : {}),
        ...(overrides.schemaVersion !== undefined ? { schemaVersion: overrides.schemaVersion } : {}),
      },
    });
    createdRecordIds.add(id);
    return id;
  }

  beforeAll(async () => {
    if (!TEST_DATABASE_URL) throw new Error("TEST_DATABASE_URL is required for this suite");
    await verifyIsolatedTestTarget(TEST_DATABASE_URL, "pronexia_test_app");
    // Set only after the guard has verified host, port, database, role, data directory,
    // role privileges, and denial of dev-database connections.
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    await startHttpApp();
  }, 15_000);

  it("rejects direct report access without the frontend gateway credential", async () => {
    const response = await fetch(`${baseUrl}/api/v1/experiments`, {
      headers: { origin: config.appOrigin },
    });
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ error: { code: "UNAUTHORIZED_GATEWAY" } });
  });

  afterEach(async () => {
    for (const id of createdRecordIds) {
      await request(`/${id}`, { method: "DELETE" }).catch(() => undefined);
    }
    createdRecordIds.clear();
  });

  afterAll(async () => {
    await app?.close();
  });

  it("rejects a reviewed result mismatch without creating a record", async () => {
    const intent = makeSaveRequest();
    const reviewed = intent.evaluation.resultSnapshot;
    if (reviewed.analysisType !== "ANALYSIS") throw new Error("Expected analysis fixture");
    const mismatched = {
      ...intent,
      evaluation: {
        ...intent.evaluation,
        resultSnapshot: {
          ...reviewed,
          result: { ...reviewed.result, grossProfitSatang: "999999999" },
        },
      },
    };

    const rejected = await save(mismatched);
    expect(rejected.response.status).toBe(409);
    expect((await rejected.response.json()).error.code).toBe("REVIEWED_RESULT_MISMATCH");
    expect(await database.requireClient().experimentRun.count({ where: { saveRequestId: intent.saveRequestId } })).toBe(0);
  });

  it("saves a matching reviewed result and replays the same intent without a duplicate", async () => {
    const intent = makeSaveRequest();
    const first = await save(intent);
    expect(first.response.status).toBe(201);
    expect(first.record?.resultSnapshot).toEqual(intent.evaluation.resultSnapshot);
    expect(first.record?.resultSnapshot.analysisType === "ANALYSIS"
      ? first.record.resultSnapshot.result.grossProfitSatang
      : undefined).toBe("7000000");

    const replay = await save(intent);
    expect(replay.response.status).toBe(200);
    expect(replay.record?.id).toBe(first.record?.id);
    expect(replay.record?.createdAt).toBe(first.record?.createdAt);
    expect(await database.requireClient().experimentRun.count({ where: { saveRequestId: intent.saveRequestId } })).toBe(1);
  });

  it("conflicts when the same save ID is retried with only a changed reviewed result", async () => {
    const intent = makeSaveRequest();
    const first = await save(intent);
    expect(first.response.status).toBe(201);
    const originalSnapshot = first.record?.resultSnapshot;
    const result = intent.evaluation.resultSnapshot;
    if (result.analysisType !== "ANALYSIS") throw new Error("Expected analysis fixture");
    const changed = {
      ...intent,
      evaluation: {
        ...intent.evaluation,
        resultSnapshot: { ...result, result: { ...result.result, grossProfitSatang: "999999999" } },
      },
    };

    const conflict = await save(changed);
    expect(conflict.response.status).toBe(409);
    expect((await conflict.response.json()).error.code).toBe("SAVE_REQUEST_CONFLICT");
    const stored = await request("/" + first.record!.id);
    expect((await stored.json()).resultSnapshot).toEqual(originalSnapshot);
    expect(await database.requireClient().experimentRun.count({ where: { saveRequestId: intent.saveRequestId } })).toBe(1);
  });

  it("serializes concurrent identical saves into one row and returns the winner", async () => {
    const intent = makeSaveRequest();
    const responses = await Promise.all(Array.from({ length: 6 }, () => save(intent)));
    expect(responses.every(({ response }) => response.status === 200 || response.status === 201)).toBe(true);
    expect(new Set(responses.map(({ record }) => record?.id)).size).toBe(1);
    expect(responses.filter(({ response }) => response.status === 201)).toHaveLength(1);
    expect(await database.requireClient().experimentRun.count({ where: { saveRequestId: intent.saveRequestId } })).toBe(1);
  });

  it("rejects conflicting reuse of a save ID and leaves the original snapshot unchanged", async () => {
    const intent = makeSaveRequest();
    const first = await save(intent);
    expect(first.response.status).toBe(201);
    const conflict = await save({ ...intent, title: "Different synthetic intent" });
    expect(conflict.response.status).toBe(409);
    const detail = await request(`/${first.record!.id}`);
    expect(detail.status).toBe(200);
    const record = await detail.json();
    expect(record.title).toBe(intent.title);
    expect(await database.requireClient().experimentRun.count({ where: { saveRequestId: intent.saveRequestId } })).toBe(1);
  });

  it("retains authoritative snapshots across an application restart for reuse", async () => {
    const intent = makeSaveRequest();
    const created = await save(intent);
    expect(created.response.status).toBe(201);
    await app.close();
    await startHttpApp();

    const detailResponse = await request(`/${created.record!.id}`);
    expect(detailResponse.status).toBe(200);
    const detail = await detailResponse.json() as ExperimentRecord;
    expect(detail.inputSnapshot).toEqual(intent.evaluation.inputSnapshot);
    expect(detail.resultSnapshot).toEqual(evaluate(intent.evaluation.inputSnapshot));
    expect(detail.analysisType).toBe(intent.evaluation.inputSnapshot.analysisType);
  });

  it("paginates tied timestamps by descending timestamp and UUID without duplicates", async () => {
    const tiedTime = new Date("2000-01-01T00:00:00.000Z");
    const ids = await Promise.all(Array.from({ length: 5 }, () => insertSyntheticRecord({ createdAt: tiedTime })));
    const seen: string[] = [];
    let cursor: string | undefined;
    for (let pageNumber = 0; pageNumber < 200; pageNumber += 1) {
      const query = new URLSearchParams({ limit: "2", ...(cursor ? { cursor } : {}) });
      const response = await request(`?${query.toString()}`);
      expect(response.status).toBe(200);
      const page = await response.json() as { items: Array<{ id: string }>; nextCursor: string | null };
      seen.push(...page.items.map((item) => item.id));
      cursor = page.nextCursor ?? undefined;
      if (!cursor) break;
      if (pageNumber === 199) throw new Error("History pagination exceeded the bounded test loop");
    }
    const fixturesInOrder = seen.filter((id) => ids.includes(id));
    expect(fixturesInOrder).toEqual([...ids].sort((left, right) => left === right ? 0 : left < right ? 1 : -1));
    expect(new Set(seen).size).toBe(seen.length);
  });

  it("reports unsupported and corrupt stored snapshots without reinterpretation", async () => {
    const unsupportedId = await insertSyntheticRecord({ schemaVersion: 2 });
    const unsupported = await request(`/${unsupportedId}`);
    expect(unsupported.status).toBe(409);
    expect((await unsupported.json()).error.code).toBe("UNSUPPORTED_SNAPSHOT_VERSION");

    const corruptId = await insertSyntheticRecord({ inputSnapshot: {}, resultSnapshot: {} });
    const corrupt = await request(`/${corruptId}`);
    expect(corrupt.status).toBe(500);
    expect((await corrupt.json()).error.code).toBe("INVALID_STORED_SNAPSHOT");
  });

  it("deletes only the requested record and reports actual persistence availability", async () => {
    const first = await save(makeSaveRequest());
    const second = await save(makeSaveRequest());
    expect(first.response.status).toBe(201);
    expect(second.response.status).toBe(201);

    const removed = await request(`/${first.record!.id}`, { method: "DELETE" });
    expect(removed.status).toBe(204);
    createdRecordIds.delete(first.record!.id);
    expect((await request(`/${first.record!.id}`)).status).toBe(404);
    expect((await request(`/${second.record!.id}`)).status).toBe(200);
    expect(await database.requireClient().experimentRun.count({ where: { id: second.record!.id } })).toBe(1);
    expect(await database.isAvailable()).toBe(true);
  });

  it.each([LEGACY_MODEL_VERSION, PREVIOUS_MODEL_VERSION])("replays %s saves without recomputation and refuses new saves from an old model", async (modelVersion) => {
    const saveRequestId = randomUUID();
    const id = await insertSyntheticRecord({ saveRequestId, modelVersion });
    const legacy = makeSaveRequest({ saveRequestId, title: "Database-only synthetic fixture", modelVersion });
    const first = await request(`/${id}`);
    expect(first.status).toBe(200);
    const original = await first.json() as ExperimentRecord;
    const replay = await save(legacy);
    expect(replay.response.status).toBe(200);
    expect(replay.record).toEqual(original);

    const legacyResult = legacy.evaluation.resultSnapshot;
    if (legacyResult.analysisType !== "ANALYSIS") throw new Error("Expected analysis fixture");
    const changedHistoricalResult = {
      ...legacy,
      evaluation: {
        ...legacy.evaluation,
        resultSnapshot: { ...legacyResult, result: { ...legacyResult.result, grossProfitSatang: "999999999" } },
      },
    };
    const conflict = await save(changedHistoricalResult);
    expect(conflict.response.status).toBe(409);
    expect((await conflict.response.json()).error.code).toBe("SAVE_REQUEST_CONFLICT");
    expect(await database.requireClient().experimentRun.count({ where: { id } })).toBe(1);
    const unchanged = await request("/" + id);
    expect((await unchanged.json()).resultSnapshot).toEqual(original.resultSnapshot);

    const freshId = randomUUID();
    const stale = await save({ ...legacy, saveRequestId: freshId });
    expect(stale.response.status).toBe(409);
    expect(await database.requireClient().experimentRun.count({ where: { saveRequestId: freshId } })).toBe(0);
  });

  it("can recreate a deleted run when the original current-model save intent is retried", async () => {
    const intent = makeSaveRequest();
    const first = await save(intent);
    expect(first.response.status).toBe(201);
    expect((await request(`/${first.record!.id}`, { method: "DELETE" })).status).toBe(204);
    createdRecordIds.delete(first.record!.id);

    const recreated = await save(intent);
    expect(recreated.response.status).toBe(201);
    expect(recreated.record!.id).not.toBe(first.record!.id);
    expect(recreated.record!.resultSnapshot).toEqual(first.record!.resultSnapshot);
    expect(await database.requireClient().experimentRun.count({ where: { saveRequestId: intent.saveRequestId } })).toBe(1);
  });

  it("commits only one record when two concurrent intents use the same request ID", async () => {
    const saveRequestId = randomUUID();
    const results = await Promise.all([
      save(makeSaveRequest({ saveRequestId, title: "Synthetic concurrent A" })),
      save(makeSaveRequest({ saveRequestId, title: "Synthetic concurrent B" })),
    ]);
    expect(results.map(({ response }) => response.status).sort()).toEqual([201, 409]);
    expect(await database.requireClient().experimentRun.count({ where: { saveRequestId } })).toBe(1);
  });

  it("persists, replays, and reopens an inverse-pricing snapshot without recomputation drift", async () => {
    const input = {
      analysisType: "INVERSE_PRICING",
      context: baseInput.context,
      unitCostSatang: "130000",
      salesQuantity: 120,
      minimumGrossProfitSatang: "7000000",
      minimumUnitPriceSatang: null,
      maximumUnitPriceSatang: null,
    } satisfies EvaluationInput;
    const intent = makeSaveRequest({ input, title: "F09 synthetic reference" });
    const first = await save(intent);
    expect(first.response.status).toBe(201);
    expect(first.record?.analysisType).toBe("INVERSE_PRICING");
    expect(first.record?.modelVersion).toBe(CURRENT_MODEL_VERSION);
    expect(first.record?.inputSnapshot).toEqual(input);
    expect(first.record?.resultSnapshot).toEqual(intent.evaluation.resultSnapshot);

    const replay = await save(intent);
    expect(replay.response.status).toBe(200);
    expect(replay.record).toEqual(first.record);

    const detail = await request(`/${first.record!.id}`);
    expect(detail.status).toBe(200);
    expect(await detail.json()).toEqual(first.record);
  });

  it("rejects a reviewed inverse-pricing result mismatch and refuses unevaluated saves", async () => {
    const input = {
      analysisType: "INVERSE_PRICING",
      context: baseInput.context,
      unitCostSatang: "130000",
      salesQuantity: 120,
      minimumGrossProfitSatang: "7000000",
      minimumUnitPriceSatang: null,
      maximumUnitPriceSatang: null,
    } satisfies EvaluationInput;
    const intent = makeSaveRequest({ input });
    const reviewed = intent.evaluation.resultSnapshot;
    if (reviewed.analysisType !== "INVERSE_PRICING") throw new Error("Expected inverse-pricing fixture");
    const countBefore = await database.requireClient().experimentRun.count();
    const mismatch = await save({
      ...intent,
      evaluation: {
        ...intent.evaluation,
        resultSnapshot: { ...reviewed, minimumRequiredUnitPriceSatang: "188335" },
      },
    });
    expect(mismatch.response.status).toBe(409);
    expect((await mismatch.response.json()).error.code).toBe("REVIEWED_RESULT_MISMATCH");
    expect(await database.requireClient().experimentRun.count()).toBe(countBefore);

    const unevaluated = makeSaveRequest({
      input: { ...input, minimumGrossProfitSatang: null },
    });
    const response = await save(unevaluated);
    expect(response.response.status).toBe(422);
    expect((await response.response.json()).error.code).toBe("ANALYSIS_NOT_SAVEABLE");
    expect(await database.requireClient().experimentRun.count()).toBe(countBefore);
  });

  it("saves meaningful partial feasibility while preserving an unknown cost", async () => {
    const input = {
      analysisType: "FEASIBILITY",
      context: baseInput.context,
      unitPriceSatang: "1000",
      unitCostSatang: null,
      availableStock: 10,
      minimumRevenueSatang: null,
      minimumGrossProfitSatang: "2000",
    } satisfies EvaluationInput;
    const saved = await save(makeSaveRequest({ input }));
    expect(saved.response.status).toBe(201);
    expect(saved.record?.inputSnapshot).toEqual(input);
    expect(saved.record?.resultSnapshot).toMatchObject({
      analysisType: "FEASIBILITY",
      status: "PARTIAL",
      bounds: { kind: "UNKNOWN", minimum: "2", maximum: "10" },
    });
  });

  it("rejects target-free feasibility and reports missing persistence instead of success", async () => {
    const countBefore = await database.requireClient().experimentRun.count();
    const noTarget = makeSaveRequest({
      input: {
        analysisType: "FEASIBILITY",
        context: baseInput.context,
        unitPriceSatang: "200000",
        unitCostSatang: null,
        availableStock: 150,
        minimumRevenueSatang: null,
        minimumGrossProfitSatang: null,
      } satisfies EvaluationInput,
    });
    const noTargetResult = noTarget.evaluation.resultSnapshot;
    if (noTargetResult.analysisType !== "FEASIBILITY") throw new Error("Expected feasibility fixture");
    const mismatchedNoTarget = {
      ...noTarget,
      evaluation: {
        ...noTarget.evaluation,
        resultSnapshot: { ...noTargetResult, limitations: [...noTargetResult.limitations, "Changed reviewed state"] },
      },
    };
    const mismatch = await save(mismatchedNoTarget);
    expect(mismatch.response.status).toBe(409);
    expect((await mismatch.response.json()).error.code).toBe("REVIEWED_RESULT_MISMATCH");
    expect(await database.requireClient().experimentRun.count()).toBe(countBefore);

    const response = await save(noTarget);
    expect(response.response.status).toBe(422);
    expect(await database.requireClient().experimentRun.count()).toBe(countBefore);

    const noDatabaseService = new ExperimentsService(new DatabaseService(""));
    await expect(noDatabaseService.save(makeSaveRequest())).rejects.toBeInstanceOf(ApiFault);
  });

  it("persists, replays, conflicts, reads, and deletes F10 SENSITIVITY reports including 21-point sweeps", async () => {
    const valuesSatang = Array.from({ length: 21 }, (_, i) => String(100000 + i * 10000));
    const sensitivityInput: EvaluationInput = {
      analysisType: "SENSITIVITY",
      context: { ...baseInput.context, quantityEvidence: "ASSUMPTION" },
      baseline: {
        unitPriceSatang: valuesSatang[10],
        unitCostSatang: "130000",
        salesQuantity: 100,
        availableStock: { units: 150, compatible: true },
      },
      sweep: { axis: "UNIT_PRICE", valuesSatang },
      minimumGrossProfitSatang: "7000000",
    };
    const req = makeSaveRequest({ input: sensitivityInput, title: "F10 21-point integration" });

    const first = await save(req);
    expect(first.response.status).toBe(201);
    const saved = first.record!;
    expect(saved.analysisType).toBe("SENSITIVITY");
    expect(saved.modelVersion).toBe("1.3.0");
    if (saved.resultSnapshot.analysisType !== "SENSITIVITY") throw new Error("Expected SENSITIVITY");
    expect(saved.resultSnapshot.points).toHaveLength(21);

    const replay = await save(req);
    expect(replay.response.status).toBe(200);
    expect(replay.record?.id).toBe(saved.id);

    const conflict = await save({ ...req, title: "Modified title" });
    expect(conflict.response.status).toBe(409);

    const detail = await request(`/${saved.id}`);
    expect(detail.status).toBe(200);
    expect((await detail.json()).analysisType).toBe("SENSITIVITY");

    const del = await request(`/${saved.id}`, { method: "DELETE" });
    expect(del.status).toBe(204);
  });

  it("AC04: reads, replays, conflicts, and rejects new saves for a frozen literal F09 1.2.0 record", async () => {
    const frozenSaveRequestId = randomUUID();
    const frozenId = randomUUID();
    const frozenInput = {
      analysisType: "INVERSE_PRICING",
      context: {
        currency: "THB",
        taxBasis: "EX_VAT",
        horizonDays: 30,
        productLabel: "Frozen 1.2.0 F09 Fixture",
        source: "DEMO",
        quantityEvidence: "ASSUMPTION",
      },
      salesQuantity: 100,
      unitCostSatang: "130000",
      minimumGrossProfitSatang: "7000000",
      minimumUnitPriceSatang: null,
      maximumUnitPriceSatang: null,
    } as const;
    const frozenResult = {
      analysisType: "INVERSE_PRICING",
      status: "FEASIBLE",
      completeness: "COMPLETE",
      businessFeasible: true,
      supportedFeasible: true,
      minimumRequiredUnitPriceSatang: "200000",
      recommendedUnitPriceSatang: "200000",
      businessPriceInterval: {
        kind: "UNBOUNDED",
        minimum: { satang: "200000", reasons: ["GROSS_PROFIT_TARGET"] },
      },
      supportedPriceInterval: {
        kind: "FINITE",
        minimum: { satang: "200000", reasons: ["GROSS_PROFIT_TARGET"] },
        maximum: { satang: "1000000000000", reasons: ["SUPPORTED_PRICE_CAP"] },
      },
      grossProfitSurplusSatang: "0",
      grossProfitShortfallSatang: "0",
      result: {
        unitPriceSatang: "200000",
        unitCostSatang: "130000",
        salesQuantity: 100,
        revenueSatang: "20000000",
        cogsSatang: "13000000",
        grossProfitSatang: "7000000",
        grossMargin: { numerator: "7", denominator: "20" },
        remainingStock: null,
        completeness: "COMPLETE",
        unavailable: [],
      },
      limitations: [],
    } as const;

    await database.requireClient().experimentRun.create({
      data: {
        id: frozenId,
        saveRequestId: frozenSaveRequestId,
        title: "Frozen 1.2.0 F09",
        analysisType: "INVERSE_PRICING",
        modelVersion: "1.2.0",
        schemaVersion: 1,
        inputSnapshot: dbJson(frozenInput),
        resultSnapshot: dbJson(frozenResult),
      },
    });
    createdRecordIds.add(frozenId);
    const countBefore = await database.requireClient().experimentRun.count();

    const detail = await request(`/${frozenId}`);
    expect(detail.status).toBe(200);
    const detailBody = await detail.json() as ExperimentRecord;
    expect(detailBody.modelVersion).toBe("1.2.0");
    expect(detailBody.inputSnapshot).toEqual(frozenInput);
    expect(detailBody.resultSnapshot).toEqual(frozenResult);

    const replay = await request("", {
      method: "POST",
      body: JSON.stringify({
        saveRequestId: frozenSaveRequestId,
        title: "Frozen 1.2.0 F09",
        evaluation: {
          requestId: randomUUID(),
          modelVersion: "1.2.0",
          schemaVersion: 1,
          inputSnapshot: frozenInput,
          resultSnapshot: frozenResult,
        },
      }),
    });
    expect(replay.status).toBe(200);
    expect((await replay.json() as ExperimentRecord).id).toBe(frozenId);

    const conflict = await request("", {
      method: "POST",
      body: JSON.stringify({
        saveRequestId: frozenSaveRequestId,
        title: "Changed 1.2.0 Title",
        evaluation: {
          requestId: randomUUID(),
          modelVersion: "1.2.0",
          schemaVersion: 1,
          inputSnapshot: frozenInput,
          resultSnapshot: frozenResult,
        },
      }),
    });
    expect(conflict.status).toBe(409);

    const staleNewSave = await request("", {
      method: "POST",
      body: JSON.stringify({
        saveRequestId: randomUUID(),
        title: "New 1.2.0 Save",
        evaluation: {
          requestId: randomUUID(),
          modelVersion: "1.2.0",
          schemaVersion: 1,
          inputSnapshot: frozenInput,
          resultSnapshot: frozenResult,
        },
      }),
    });
    expect(staleNewSave.status).toBe(409);

    expect(await database.requireClient().experimentRun.count()).toBe(countBefore);
    const afterDetail = await request(`/${frozenId}`);
    const afterBody = await afterDetail.json() as ExperimentRecord;
    expect(afterBody.inputSnapshot).toEqual(frozenInput);
    expect(afterBody.resultSnapshot).toEqual(frozenResult);
  });
});
