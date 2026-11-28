import "dotenv/config";
import { defineConfig } from "prisma/config";

const migrationUrl =
  process.env.MIGRATION_DATABASE_URL ??
  "postgresql://unconfigured:unconfigured@127.0.0.1:5433/unconfigured";

export default defineConfig({
  schema: "apps/backend/prisma/schema.prisma",
  migrations: {
    path: "apps/backend/prisma/migrations",
  },
  datasource: {
    url: migrationUrl,
  },
});
