import { Injectable } from "@nestjs/common";
import {
  ArchiveProductSchema,
  CreateProductSchema,
  ProductIdSchema,
  ProductListQuerySchema,
  ProductListResponseSchema,
  ProductRecordSchema,
  UpdateProductSchema,
  type ProductListQuery,
  type ProductListResponse,
  type ProductRecord,
} from "@pronexia/contracts";
import { Prisma, type Product } from "../../generated/prisma/client.js";
import { DatabaseService } from "../database/database.service.js";
import { ApiFault } from "../experiments/api-fault.js";

type ProductCursor = {
  version: 1;
  sortBy: ProductListQuery["sortBy"];
  sortOrder: ProductListQuery["sortOrder"];
  status: ProductListQuery["status"];
  search: string;
  sortValue: string;
  id: string;
};

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function toProductRecord(row: Product): ProductRecord {
  const parsed = ProductRecordSchema.safeParse({
    id: row.id,
    sku: row.sku,
    name: row.name,
    category: row.category,
    unitPriceSatang: row.unitPriceSatang.toString(),
    unitCostSatang: row.unitCostSatang === null ? null : row.unitCostSatang.toString(),
    source: row.source,
    revision: row.revision,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    archivedAt: row.archivedAt ? row.archivedAt.toISOString() : null,
  });
  if (!parsed.success) {
    throw new ApiFault(500, "INVALID_STORED_PRODUCT", "The stored product could not be read safely");
  }
  return parsed.data;
}

function encodeCursor(row: Product, query: ProductListQuery): string {
  const sortValue =
    query.sortBy === "updatedAt"
      ? row.updatedAt.toISOString()
      : query.sortBy === "createdAt"
        ? row.createdAt.toISOString()
        : query.sortBy === "unitPriceSatang"
          ? row.unitPriceSatang.toString()
          : query.sortBy === "name"
            ? row.name
            : row.sku;
  const payload: ProductCursor = {
    version: 1,
    sortBy: query.sortBy,
    sortOrder: query.sortOrder,
    status: query.status,
    search: query.search ?? "",
    sortValue,
    id: row.id,
  };
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

const CANONICAL_NON_NEGATIVE_INT = /^(0|[1-9]\d*)$/;
const MAX_UNIT_PRICE_SATANG = 1_000_000_000_000n;
const DB_UNAVAILABLE_CODES = new Set([
  "P1000", "P1001", "P1002", "P1003", "P1008", "P1011", "P1017", "P2024",
  "ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "ENOTFOUND",
  "57P01", "57P02", "57P03", "08000", "08003", "08006",
]);

function isDatabaseAvailabilityError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const record = error as { code?: unknown; name?: unknown; message?: unknown };
  if (typeof record.code === "string" && DB_UNAVAILABLE_CODES.has(record.code)) return true;
  if (record.name === "PrismaClientInitializationError" || record.name === "PrismaClientRustPanicError") return true;
  if (typeof record.message === "string") {
    const msg = record.message;
    if (
      msg.includes("Can't reach database server") ||
      msg.includes("Connection terminated") ||
      msg.includes("ECONNREFUSED") ||
      msg.includes("Database is not configured")
    ) {
      return true;
    }
  }
  return false;
}

function decodeCursor(raw: string, query: ProductListQuery): ProductCursor {
  try {
    const json = Buffer.from(raw, "base64url").toString("utf8");
    if (Buffer.from(json, "utf8").toString("base64url") !== raw) throw new Error("non-canonical");
    const parsed = JSON.parse(json) as Partial<ProductCursor>;
    if (
      parsed.version !== 1 ||
      parsed.sortBy !== query.sortBy ||
      parsed.sortOrder !== query.sortOrder ||
      parsed.status !== query.status ||
      parsed.search !== (query.search ?? "") ||
      typeof parsed.sortValue !== "string" ||
      !ProductIdSchema.safeParse(parsed.id).success
    ) {
      throw new Error("mismatch");
    }
    if (query.sortBy === "updatedAt" || query.sortBy === "createdAt") {
      const date = new Date(parsed.sortValue);
      if (Number.isNaN(date.getTime()) || date.toISOString() !== parsed.sortValue) {
        throw new Error("invalid-date");
      }
    } else if (query.sortBy === "unitPriceSatang") {
      if (!CANONICAL_NON_NEGATIVE_INT.test(parsed.sortValue)) {
        throw new Error("invalid-price");
      }
      const price = BigInt(parsed.sortValue);
      if (price < 0n || price > MAX_UNIT_PRICE_SATANG) {
        throw new Error("price-out-of-range");
      }
    }
    return parsed as ProductCursor;
  } catch {
    throw new ApiFault(400, "INVALID_CURSOR", "Product list cursor is invalid");
  }
}

@Injectable()
export class ProductsService {
  constructor(private readonly database: DatabaseService) {}

  private get prisma() {
    try {
      return this.database.requireClient();
    } catch {
      throw new ApiFault(503, "DATABASE_UNAVAILABLE", "Product catalog is temporarily unavailable");
    }
  }

  async create(untrustedBody: unknown): Promise<{ record: ProductRecord; replayed: boolean }> {
    const parsed = CreateProductSchema.safeParse(untrustedBody);
    if (!parsed.success) {
      throw new ApiFault(400, "VALIDATION_ERROR", "Invalid product creation request");
    }
    const input = parsed.data;

    try {
      const existing = await this.prisma.product.findUnique({ where: { id: input.id } });
      if (existing) {
        const sameIntent =
          existing.revision === 1 &&
          existing.archivedAt === null &&
          existing.sku === input.sku &&
          existing.name === input.name &&
          existing.category === input.category &&
          existing.unitPriceSatang.toString() === input.unitPriceSatang &&
          (existing.unitCostSatang === null ? null : existing.unitCostSatang.toString()) === input.unitCostSatang;
        if (!sameIntent) {
          throw new ApiFault(409, "PRODUCT_CONFLICT", "This product ID is already used for a different product");
        }
        return { record: toProductRecord(existing), replayed: true };
      }

      const created = await this.prisma.product.create({
        data: {
          id: input.id,
          sku: input.sku,
          name: input.name,
          category: input.category,
          unitPriceSatang: BigInt(input.unitPriceSatang),
          unitCostSatang: input.unitCostSatang === null ? null : BigInt(input.unitCostSatang),
          source: "MANUAL",
          seedKey: null,
          revision: 1,
        },
      });
      return { record: toProductRecord(created), replayed: false };
    } catch (error) {
      if (error instanceof ApiFault) throw error;
      if (isUniqueViolation(error)) {
        try {
          const winner = await this.prisma.product.findUnique({ where: { id: input.id } });
          if (winner) {
            const sameIntent =
              winner.revision === 1 &&
              winner.archivedAt === null &&
              winner.sku === input.sku &&
              winner.name === input.name &&
              winner.category === input.category &&
              winner.unitPriceSatang.toString() === input.unitPriceSatang &&
              (winner.unitCostSatang === null ? null : winner.unitCostSatang.toString()) === input.unitCostSatang;
            if (sameIntent) return { record: toProductRecord(winner), replayed: true };
          }
        } catch (readError) {
          if (readError instanceof ApiFault) throw readError;
          if (isDatabaseAvailabilityError(readError)) {
            throw new ApiFault(503, "DATABASE_UNAVAILABLE", "Product creation could not be confirmed; retry with the same product ID");
          }
          throw readError;
        }
        throw new ApiFault(409, "PRODUCT_SKU_CONFLICT", "A product with this SKU or ID already exists");
      }
      if (isDatabaseAvailabilityError(error)) {
        throw new ApiFault(503, "DATABASE_UNAVAILABLE", "Product creation could not be confirmed; retry with the same product ID");
      }
      throw error;
    }
  }

  async getById(id: string): Promise<ProductRecord> {
    if (!ProductIdSchema.safeParse(id).success) {
      throw new ApiFault(400, "INVALID_PRODUCT_ID", "Product ID must be a valid UUID");
    }
    try {
      const row = await this.prisma.product.findUnique({ where: { id } });
      if (!row) throw new ApiFault(404, "PRODUCT_NOT_FOUND", "Product not found");
      return toProductRecord(row);
    } catch (error) {
      if (error instanceof ApiFault) throw error;
      if (isDatabaseAvailabilityError(error)) {
        throw new ApiFault(503, "DATABASE_UNAVAILABLE", "Product catalog is temporarily unavailable");
      }
      throw error;
    }
  }

  async update(id: string, untrustedBody: unknown): Promise<ProductRecord> {
    if (!ProductIdSchema.safeParse(id).success) {
      throw new ApiFault(400, "INVALID_PRODUCT_ID", "Product ID must be a valid UUID");
    }
    const parsed = UpdateProductSchema.safeParse(untrustedBody);
    if (!parsed.success) {
      throw new ApiFault(400, "VALIDATION_ERROR", "Invalid product update request");
    }
    const input = parsed.data;

    try {
      const updated = await this.prisma.product.updateMany({
        where: { id, revision: input.expectedRevision, archivedAt: null },
        data: {
          name: input.name,
          category: input.category,
          unitPriceSatang: BigInt(input.unitPriceSatang),
          unitCostSatang: input.unitCostSatang === null ? null : BigInt(input.unitCostSatang),
          revision: { increment: 1 },
          updatedAt: new Date(),
        },
      });

      if (updated.count === 0) {
        const current = await this.prisma.product.findUnique({ where: { id } });
        if (!current) throw new ApiFault(404, "PRODUCT_NOT_FOUND", "Product not found");
        if (current.archivedAt !== null) {
          throw new ApiFault(409, "PRODUCT_ARCHIVED", "Archived products cannot be edited");
        }
        throw new ApiFault(409, "REVISION_CONFLICT", "Product was modified by another request");
      }

      const row = await this.prisma.product.findUnique({ where: { id } });
      if (!row) throw new ApiFault(404, "PRODUCT_NOT_FOUND", "Product not found");
      return toProductRecord(row);
    } catch (error) {
      if (error instanceof ApiFault) throw error;
      if (isDatabaseAvailabilityError(error)) {
        throw new ApiFault(503, "DATABASE_UNAVAILABLE", "Product update could not be confirmed; reload the catalog to check its current state");
      }
      throw error;
    }
  }

  async archive(id: string, untrustedBody: unknown): Promise<void> {
    if (!ProductIdSchema.safeParse(id).success) {
      throw new ApiFault(400, "INVALID_PRODUCT_ID", "Product ID must be a valid UUID");
    }
    const parsed = ArchiveProductSchema.safeParse(untrustedBody);
    if (!parsed.success) {
      throw new ApiFault(400, "VALIDATION_ERROR", "Invalid product archive request");
    }

    const now = new Date();
    try {
      const updated = await this.prisma.product.updateMany({
        where: { id, revision: parsed.data.expectedRevision, archivedAt: null },
        data: {
          archivedAt: now,
          updatedAt: now,
          revision: { increment: 1 },
        },
      });

      if (updated.count === 0) {
        const current = await this.prisma.product.findUnique({ where: { id } });
        if (!current) throw new ApiFault(404, "PRODUCT_NOT_FOUND", "Product not found");
        if (current.archivedAt !== null) {
          throw new ApiFault(409, "PRODUCT_ALREADY_ARCHIVED", "Product is already archived");
        }
        throw new ApiFault(409, "REVISION_CONFLICT", "Product was modified by another request");
      }
    } catch (error) {
      if (error instanceof ApiFault) throw error;
      if (isDatabaseAvailabilityError(error)) {
        throw new ApiFault(503, "DATABASE_UNAVAILABLE", "Product archive could not be confirmed; reload the catalog to check its current state");
      }
      throw error;
    }
  }

  async list(rawQuery: Record<string, unknown>): Promise<ProductListResponse> {
    const parsed = ProductListQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      throw new ApiFault(400, "INVALID_QUERY", "Product list query is invalid");
    }
    const query = parsed.data;
    const cursor = query.cursor ? decodeCursor(query.cursor, query) : null;

    const whereClauses: Prisma.ProductWhereInput[] = [];
    if (query.status === "ACTIVE") whereClauses.push({ archivedAt: null });
    else if (query.status === "ARCHIVED") whereClauses.push({ archivedAt: { not: null } });

    if (query.search && query.search.length > 0) {
      whereClauses.push({
        OR: [
          { sku: { contains: query.search, mode: "insensitive" } },
          { name: { contains: query.search, mode: "insensitive" } },
          { category: { contains: query.search, mode: "insensitive" } },
        ],
      });
    }

    if (cursor) {
      const op = query.sortOrder === "desc" ? "lt" : "gt";
      const val: string | number | Date | bigint =
        query.sortBy === "updatedAt" || query.sortBy === "createdAt"
          ? new Date(cursor.sortValue)
          : query.sortBy === "unitPriceSatang"
            ? BigInt(cursor.sortValue)
            : cursor.sortValue;
      whereClauses.push({
        OR: [
          { [query.sortBy]: { [op]: val } },
          { [query.sortBy]: val, id: { [op]: cursor.id } },
        ],
      });
    }

    try {
      const rows = await this.prisma.product.findMany({
        where: whereClauses.length > 0 ? { AND: whereClauses } : undefined,
        orderBy: [{ [query.sortBy]: query.sortOrder }, { id: query.sortOrder }],
        take: query.limit + 1,
      });

      const hasMore = rows.length > query.limit;
      const pageRows = hasMore ? rows.slice(0, query.limit) : rows;
      const nextCursor = hasMore ? encodeCursor(pageRows[pageRows.length - 1], query) : null;

      return ProductListResponseSchema.parse({
        items: pageRows.map(toProductRecord),
        nextCursor,
      });
    } catch (error) {
      if (error instanceof ApiFault) throw error;
      if (isDatabaseAvailabilityError(error)) {
        throw new ApiFault(503, "DATABASE_UNAVAILABLE", "Product catalog is temporarily unavailable");
      }
      throw error;
    }
  }
}
