import { Controller, Get } from "@nestjs/common";
import { HealthResponseSchema } from "@pronexia/contracts";

@Controller("api/v1/health")
export class HealthController {
  @Get()
  getHealth() {
    return HealthResponseSchema.parse({
      status: "ok",
      database: "unavailable",
    });
  }
}
