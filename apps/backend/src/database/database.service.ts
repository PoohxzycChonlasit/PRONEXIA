import { Inject, Injectable, OnModuleDestroy, Optional } from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.js";

export const DATABASE_URL = Symbol("DATABASE_URL");

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  readonly prisma: PrismaClient | null;

  constructor(@Optional() @Inject(DATABASE_URL) databaseUrl: string | undefined = process.env.DATABASE_URL) {
    const connectionString = databaseUrl?.trim();
    this.prisma = connectionString
      ? new PrismaClient({ adapter: new PrismaPg({ connectionString }) })
      : null;
  }

  requireClient(): PrismaClient {
    if (!this.prisma) throw new Error("Database is not configured");
    return this.prisma;
  }

  async isAvailable(): Promise<boolean> {
    if (!this.prisma) return false;
    try {
      await this.prisma.$queryRaw`SELECT 1 FROM public.experiment_runs LIMIT 1`;
      return true;
    } catch {
      return false;
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.prisma?.$disconnect();
  }
}
