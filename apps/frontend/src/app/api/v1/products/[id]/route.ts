import { NextRequest } from "next/server";
import { ArchiveProductSchema, ProductIdSchema, UpdateProductSchema } from "@pronexia/contracts";
import { apiErrorResponse, proxyProductRequest, readBoundedJson } from "../../../../../lib/product-gateway";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!ProductIdSchema.safeParse(id).success) return apiErrorResponse(400, "INVALID_PRODUCT_ID", "รหัสสินค้าไม่ถูกต้อง");
  return proxyProductRequest(request, `/${id}`, "GET");
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!ProductIdSchema.safeParse(id).success) return apiErrorResponse(400, "INVALID_PRODUCT_ID", "รหัสสินค้าไม่ถูกต้อง");
  const parsedBody = await readBoundedJson(request);
  if ("response" in parsedBody) return parsedBody.response;
  const parsed = UpdateProductSchema.safeParse(parsedBody.body);
  if (!parsed.success) return apiErrorResponse(400, "VALIDATION_ERROR", "ข้อมูลแก้ไขสินค้าไม่ถูกต้อง");
  return proxyProductRequest(request, `/${id}`, "PATCH", parsed.data);
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!ProductIdSchema.safeParse(id).success) return apiErrorResponse(400, "INVALID_PRODUCT_ID", "รหัสสินค้าไม่ถูกต้อง");
  const parsedBody = await readBoundedJson(request);
  if ("response" in parsedBody) return parsedBody.response;
  const parsed = ArchiveProductSchema.safeParse(parsedBody.body);
  if (!parsed.success) return apiErrorResponse(400, "VALIDATION_ERROR", "ข้อมูลเก็บถาวรสินค้าไม่ถูกต้อง");
  return proxyProductRequest(request, `/${id}`, "DELETE", parsed.data);
}
