import { HttpException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { ApiErrorSchema } from "@pronexia/contracts";
import type { z } from "zod";

type ApiError = z.infer<typeof ApiErrorSchema>;

export class ApiFault extends HttpException {
  constructor(
    status: number,
    code: string,
    message: string,
    requestId: string = randomUUID(),
    details?: ApiError["error"]["details"],
  ) {
    super({ error: { code, message, requestId, ...(details ? { details } : {}) } }, status);
  }
}

export function validationFault(
  code: string,
  message: string,
  issues: readonly { path: PropertyKey[]; message: string }[],
  requestId: string = randomUUID(),
): ApiFault {
  return new ApiFault(
    400,
    code,
    message,
    requestId,
    issues.slice(0, 10).map((issue) => ({
      field: issue.path.map(String).join(".").slice(0, 100) || "body",
      reason: "Invalid value",
    })),
  );
}
