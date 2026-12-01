import { Global, Module, type DynamicModule } from "@nestjs/common";
import type { BackendConfig } from "./config.js";
import { DecisionsController } from "./decisions/decisions.controller.js";
import { DATABASE_URL, DatabaseService } from "./database/database.service.js";
import { ExperimentsController } from "./experiments/experiments.controller.js";
import { ExperimentsService } from "./experiments/experiments.service.js";
import { HealthController } from "./health.controller.js";
import { ProductsModule } from "./products/products.module.js";
import { BACKEND_CONFIG, GatewayGuard } from "./security/gateway.guard.js";

@Global()
@Module({})
export class AppModule {
  static register(config: BackendConfig): DynamicModule {
    return {
      module: AppModule,
      imports: [ProductsModule],
      controllers: [DecisionsController, ExperimentsController, HealthController],
      providers: [
        { provide: BACKEND_CONFIG, useValue: config },
        { provide: DATABASE_URL, useFactory: () => process.env.DATABASE_URL },
        DatabaseService,
        ExperimentsService,
        GatewayGuard,
      ],
      exports: [BACKEND_CONFIG, DatabaseService, GatewayGuard],
    };
  }
}
