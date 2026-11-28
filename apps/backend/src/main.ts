import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { loadBackendConfig } from "./config.js";

async function bootstrap() {
  const config = loadBackendConfig();
  const app = await NestFactory.create(AppModule.register(config), {
    logger: ["error", "warn", "log"],
  });
  await app.listen(config.port, config.host);
}

bootstrap().catch((err: unknown) => {
  console.error("Failed to start PRONEXIA backend:", err instanceof Error ? err.message : err);
  process.exit(1);
});
