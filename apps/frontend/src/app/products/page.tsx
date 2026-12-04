import { PageHeader } from "../../ui";
import { ProductsPageClient } from "../../features/products/components/ProductsPageClient";

export default function ProductsPage() {
  return (
    <main className="mx-auto w-full max-w-[1680px] px-2.5 py-2 sm:px-4">
      <PageHeader
        title="คลังสินค้า (Product Catalog)"
        description="จัดการราคาขาย ต้นทุนต่อชิ้น และส่งสินค้าเข้าสู่ Decision Lab ได้ทั้ง 5 โหมด"
      />
      <ProductsPageClient />
    </main>
  );
}
