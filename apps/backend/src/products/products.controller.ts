import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, Res, UseGuards } from "@nestjs/common";
import { GatewayGuard } from "../security/gateway.guard.js";
import { ProductsService } from "./products.service.js";

@Controller("api/v1/products")
@UseGuards(GatewayGuard)
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  async list(@Query() query: Record<string, unknown>) {
    return this.products.list(query);
  }

  @Get(":id")
  async getById(@Param("id") id: string) {
    return this.products.getById(id);
  }

  @Post()
  async create(@Body() body: unknown, @Res({ passthrough: true }) response: { status(code: number): void }) {
    const result = await this.products.create(body);
    response.status(result.replayed ? 200 : 201);
    return result.record;
  }

  @Patch(":id")
  async update(@Param("id") id: string, @Body() body: unknown) {
    return this.products.update(id, body);
  }

  @Delete(":id")
  @HttpCode(204)
  async archive(@Param("id") id: string, @Body() body: unknown) {
    await this.products.archive(id, body);
  }
}
