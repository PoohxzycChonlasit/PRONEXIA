"use client";

import { PageHeader } from "../../ui";
import { ProductsPageClient } from "../../features/products/components/ProductsPageClient";
import { useAppLocale } from "../../lib/app-locale";

export default function ProductsPage() {
  const { isTh } = useAppLocale();
  return (
    <main className="mx-auto w-full max-w-[1680px] px-2.5 py-2 sm:px-4">
      <PageHeader
        title={isTh ? "คลังสินค้า (Product Catalog)" : "Product Catalog"}
        description={
          isTh
            ? "จัดการราคาขาย ต้นทุนต่อชิ้น และส่งสินค้าเข้าสู่ Decision Lab ได้ทั้ง 5 โหมด"
            : "Manage unit prices, unit costs, and send products directly into all 5 Decision Lab modes."
        }
      />
      <ProductsPageClient />
    </main>
  );
}
