import { z } from "zod";
import { UnitMoneySchema } from "./schemas.js";

const SKU_GRAMMAR = /^[A-Z0-9][A-Z0-9_-]{0,63}$/;

export function normalizeProductSku(raw: string): string {
  return raw.trim().toUpperCase();
}

export const ProductIdSchema = z.string().uuid();

export const ProductSkuSchema = z
  .string()
  .transform(normalizeProductSku)
  .refine((sku) => SKU_GRAMMAR.test(sku), "SKU must be 1-64 uppercase alphanumeric characters, hyphens, or underscores");

export const ProductNameSchema = z.string().trim().min(1, "Product name is required").max(120, "Product name is too long");

export const ProductCategorySchema = z
  .string()
  .trim()
  .min(1, "Category cannot be blank")
  .max(80, "Category is too long")
  .nullable();

export const ProductSourceSchema = z.enum(["MANUAL", "DEMO"]);
export const ProductStatusFilterSchema = z.enum(["ACTIVE", "ARCHIVED", "ALL"]);
export const ProductSortFieldSchema = z.enum(["updatedAt", "createdAt", "name", "sku", "unitPriceSatang"]);
export const SortDirectionSchema = z.enum(["asc", "desc"]);

export const ProductRecordSchema = z.strictObject({
  id: ProductIdSchema,
  sku: ProductSkuSchema,
  name: ProductNameSchema,
  category: ProductCategorySchema,
  unitPriceSatang: UnitMoneySchema,
  unitCostSatang: UnitMoneySchema.nullable(),
  source: ProductSourceSchema,
  revision: z.number().int().positive(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  archivedAt: z.string().datetime().nullable(),
});

export const CreateProductSchema = z.strictObject({
  id: ProductIdSchema,
  sku: ProductSkuSchema,
  name: ProductNameSchema,
  category: ProductCategorySchema,
  unitPriceSatang: UnitMoneySchema,
  unitCostSatang: UnitMoneySchema.nullable(),
});

export const UpdateProductSchema = z.strictObject({
  expectedRevision: z.number().int().positive(),
  name: ProductNameSchema,
  category: ProductCategorySchema,
  unitPriceSatang: UnitMoneySchema,
  unitCostSatang: UnitMoneySchema.nullable(),
});

export const ArchiveProductSchema = z.strictObject({
  expectedRevision: z.number().int().positive(),
});

export const ProductListQuerySchema = z.strictObject({
  search: z.string().trim().max(120).optional(),
  status: ProductStatusFilterSchema.default("ACTIVE"),
  sortBy: ProductSortFieldSchema.default("updatedAt"),
  sortOrder: SortDirectionSchema.default("desc"),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().max(512).optional(),
});

export const ProductListResponseSchema = z.strictObject({
  items: z.array(ProductRecordSchema),
  nextCursor: z.string().nullable(),
});

export type ProductSource = z.infer<typeof ProductSourceSchema>;
export type ProductStatusFilter = z.infer<typeof ProductStatusFilterSchema>;
export type ProductSortField = z.infer<typeof ProductSortFieldSchema>;
export type SortDirection = z.infer<typeof SortDirectionSchema>;
export type ProductRecord = z.infer<typeof ProductRecordSchema>;
export type CreateProductInput = z.infer<typeof CreateProductSchema>;
export type UpdateProductInput = z.infer<typeof UpdateProductSchema>;
export type ArchiveProductInput = z.infer<typeof ArchiveProductSchema>;
export type ProductListQuery = z.infer<typeof ProductListQuerySchema>;
export type ProductListResponse = z.infer<typeof ProductListResponseSchema>;
