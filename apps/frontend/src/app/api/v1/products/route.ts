import { NextRequest } from "next/server";
import { CreateProductSchema, ProductListQuerySchema } from "@pronexia/contracts";
import { apiErrorResponse, proxyProductRequest, readBoundedJson } from "../../../../lib/product-gateway";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const parsed = ProductListQuerySchema.safeParse({
    search: params.get("search") ?? undefined,
    status: params.get("status") ?? undefined,
    sortBy: params.get("sortBy") ?? undefined,
    sortOrder: params.get("sortOrder") ?? undefined,
    limit: params.get("limit") ?? undefined,
    cursor: params.get("cursor") ?? undefined,
  });
  if (!parsed.success) return apiErrorResponse(400, "VALIDATION_ERROR", "พารามิเตอร์ค้นหาสินค้าไม่ถูกต้อง");

  const query = new URLSearchParams({
    status: parsed.data.status,
    sortBy: parsed.data.sortBy,
    sortOrder: parsed.data.sortOrder,
    limit: String(parsed.data.limit),
  });
  if (parsed.data.search) query.set("search", parsed.data.search);
  if (parsed.data.cursor) query.set("cursor", parsed.data.cursor);

  return proxyProductRequest(request, `?${query}`, "GET");
}

export async function POST(request: NextRequest) {
  const parsedBody = await readBoundedJson(request);
  if ("response" in parsedBody) return parsedBody.response;
  const parsed = CreateProductSchema.safeParse(parsedBody.body);
  if (!parsed.success) return apiErrorResponse(400, "VALIDATION_ERROR", "ข้อมูลสร้างสินค้าไม่ถูกต้อง");
  return proxyProductRequest(request, "", "POST", parsed.data);
}
