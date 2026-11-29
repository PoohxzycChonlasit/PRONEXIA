import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  CURRENT_MODEL_VERSION,
  EvaluateRequestSchema,
  EvaluationEnvelopeSchema,
  type EvaluationEnvelope,
} from '@pronexia/contracts';
import { evaluate } from '../engine/index.js';
import { GatewayGuard } from '../security/gateway.guard.js';

@Controller('api/v1/decisions')
@UseGuards(GatewayGuard)
export class DecisionsController {
  @Post('evaluate')
  @HttpCode(200)
  evaluateDecision(@Body() body: unknown): EvaluationEnvelope {
    const parsed = EvaluateRequestSchema.safeParse(body);
    if (!parsed.success) {
      const candidateRequestId =
        typeof body === 'object' &&
        body !== null &&
        'requestId' in body &&
        typeof (body as { requestId: unknown }).requestId === 'string'
          ? (body as { requestId: string }).requestId
          : undefined;
      const requestId = candidateRequestId && EvaluateRequestSchema.shape.requestId.safeParse(candidateRequestId).success
        ? candidateRequestId
        : randomUUID();
      throw new BadRequestException({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid evaluation request',
          requestId,
          details: parsed.error.issues.slice(0, 10).map((issue) => ({
            field: issue.path.join('.') || 'body',
            reason: issue.message.slice(0, 120),
          })),
        },
      });
    }

    const resultSnapshot = evaluate(parsed.data.input);
    return EvaluationEnvelopeSchema.parse({
      requestId: parsed.data.requestId,
      modelVersion: CURRENT_MODEL_VERSION,
      schemaVersion: 1,
      inputSnapshot: parsed.data.input,
      resultSnapshot,
    });
  }
}
