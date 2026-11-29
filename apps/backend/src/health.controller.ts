import { Controller, Get } from "@nestjs/common";
import { HealthResponseSchema } from "@pronexia/contracts";
import { DatabaseService } from "./database/database.service.js";

@Controller("api/v1/health")
export class HealthController {
  constructor(private readonly database: DatabaseService) {}

  @Get()
  async getHealth() {
    return HealthResponseSchema.parse({
      status: "ok",
      database: await this.database.isAvailable() ? "available" : "unavailable",
    });
  }
}
