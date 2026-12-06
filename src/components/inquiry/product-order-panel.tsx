"use client";

import type { FormProduct } from "./order-model";
import { OrderSummaryCard, ProductPicker, useOrderSync } from "./product-picker";

/**
 * Trang chi tiết sản phẩm: cùng bảng chọn với trang chủ (mockup design/bang-gia-dat-hang.html).
 * Lựa chọn lưu chung (sessionStorage) → bấm "Đặt hàng" sang form trang chủ vẫn giữ nguyên.
 * Tóm tắt tính trên MỌI sản phẩm để thấy cả hàng đã chọn ở trang khác.
 */
export function ProductOrderPanel({
  product,
  allProducts,
  orderHref,
}: {
  product: FormProduct;
  allProducts: FormProduct[];
  orderHref: string;
}) {
  useOrderSync(allProducts);
  return (
    <div className="grid gap-4">
      <ProductPicker products={[product]} detailLinks={false} showHeader={false} />
      <OrderSummaryCard products={allProducts} mode="picker" orderHref={orderHref} />
    </div>
  );
}
