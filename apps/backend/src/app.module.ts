import { Module, type DynamicModule } from "@nestjs/common";
import type { BackendConfig } from "./config.js";
import { DecisionsController } from "./decisions/decisions.controller.js";
import { HealthController } from "./health.controller.js";
import { BACKEND_CONFIG, GatewayGuard } from "./security/gateway.guard.js";

@Module({})
export class AppModule {
  static register(config: BackendConfig): DynamicModule {
    return {
      module: AppModule,
      controllers: [DecisionsController, HealthController],
      providers: [
        { provide: BACKEND_CONFIG, useValue: config },
        GatewayGuard,
      ],
    };
  }
}
