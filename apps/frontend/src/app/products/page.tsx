import { PageHeader } from "../../ui";
import { ProductsPageClient } from "../../features/products/components/ProductsPageClient";

export default function ProductsPage() {
  return (
    <main className="mx-auto w-full max-w-[var(--px-content-wide)] px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        title="คลังสินค้า (Product Catalog)"
        description="จัดการราคาขาย ต้นทุนต่อชิ้น และส่งสินค้าเข้าสู่ Decision Lab ได้ทั้ง 5 โหมด"
      />
      <ProductsPageClient />
    </main>
  );
}
