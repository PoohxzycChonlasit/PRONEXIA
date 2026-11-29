import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query, Res, UseGuards } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import {
  HistoryQuerySchema,
  SaveRequestSchema,
  SavedExperimentResponseSchema,
} from "@pronexia/contracts";
import { GatewayGuard } from "../security/gateway.guard.js";
import { validationFault } from "./api-fault.js";
import { ExperimentsService } from "./experiments.service.js";

type StatusResponse = { status(code: number): StatusResponse };

@Controller("api/v1/experiments")
@UseGuards(GatewayGuard)
export class ExperimentsController {
  constructor(private readonly experiments: ExperimentsService) {}

  @Post()
  async save(@Body() body: unknown, @Res({ passthrough: true }) response: StatusResponse) {
    const parsed = SaveRequestSchema.safeParse(body);
    if (!parsed.success) {
      const candidateId = typeof body === "object" && body !== null && "saveRequestId" in body &&
        typeof (body as { saveRequestId?: unknown }).saveRequestId === "string" &&
        SaveRequestSchema.shape.saveRequestId.safeParse((body as { saveRequestId: string }).saveRequestId).success
        ? (body as { saveRequestId: string }).saveRequestId
        : randomUUID();
      throw validationFault("VALIDATION_ERROR", "Invalid save request", parsed.error.issues, candidateId);
    }
    const result = await this.experiments.save(parsed.data);
    const record = SavedExperimentResponseSchema.parse(result.record);
    response.status(result.replayed ? 200 : 201);
    return record;
  }

  @Get()
  async history(@Query() query: unknown) {
    const parsed = HistoryQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw validationFault("VALIDATION_ERROR", "Invalid history query", parsed.error.issues);
    }
    return this.experiments.history(parsed.data);
  }

  @Get(":id")
  detail(@Param("id") id: string) {
    return this.experiments.detail(id);
  }

  @Delete(":id")
  @HttpCode(204)
  async deleteExperiment(@Param("id") id: string) {
    await this.experiments.delete(id);
    return undefined;
  }
}
