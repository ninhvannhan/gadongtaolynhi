import { OrderPicker } from "@/components/inquiry/order-picker";
import { toFormProduct } from "@/components/inquiry/order-model";
import { SectionHeading } from "@/components/site/section-heading";
import type { LandingContent } from "@/modules/content/landing-content";
import type { ProductView } from "@/modules/product/server/queries";

/**
 * Khối Sản phẩm = bảng giá kiêm bảng chọn (D-047, mockup đã duyệt design/bang-gia-dat-hang.html):
 * khách bấm + ngay trên bảng giá rồi sang form đặt hàng nhập thông tin nhận hàng.
 */
export function ProductsSection({
  content,
  products,
}: {
  content: LandingContent<"products">;
  products: ProductView[];
}) {
  if (products.length === 0) return null;
  return (
    <section id="san-pham" className="section-y scroll-mt-(--header-h)">
      <div className="container-page">
        <SectionHeading eyebrow={content.eyebrow} title={content.title} description={content.description} />
        <OrderPicker products={products.map(toFormProduct)} />
      </div>
    </section>
  );
}
