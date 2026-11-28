import { CanActivate, ExecutionContext, ForbiddenException, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { timingSafeEqual, randomUUID } from "node:crypto";
interface HttpRequestLike {
  headers: Record<string, string | string[] | undefined>;
}
import type { BackendConfig } from "../config.js";

export const BACKEND_CONFIG = Symbol("BACKEND_CONFIG");

function safeEqual(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, "utf8");
  const bBuf = Buffer.from(b, "utf8");
  if (aBuf.length !== bBuf.length) {
    return false;
  }
  return timingSafeEqual(aBuf, bBuf);
}

@Injectable()
export class GatewayGuard implements CanActivate {
  constructor(@Inject(BACKEND_CONFIG) private readonly config: BackendConfig) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<HttpRequestLike>();
    const requestId = randomUUID();

    const expectedHost = `${this.config.host}:${this.config.port}`;
    const hostHeader = req.headers.host;
    if (!hostHeader || hostHeader !== expectedHost) {
      throw new ForbiddenException({
        error: { code: "INVALID_HOST", message: "Invalid Host header", requestId },
      });
    }

    const originHeader = req.headers.origin;
    if (originHeader !== undefined && originHeader !== this.config.appOrigin) {
      throw new ForbiddenException({
        error: { code: "INVALID_ORIGIN", message: "Invalid Origin header", requestId },
      });
    }

    const secretHeader = req.headers["x-pronexia-internal-secret"];
    const secret = Array.isArray(secretHeader) ? secretHeader[0] : secretHeader;
    if (!secret || !safeEqual(secret, this.config.internalApiSecret)) {
      throw new UnauthorizedException({
        error: { code: "UNAUTHORIZED_GATEWAY", message: "Missing or invalid gateway credential", requestId },
      });
    }

    return true;
  }
}
