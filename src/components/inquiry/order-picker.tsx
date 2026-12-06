"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { type FormProduct, pickerAnchor } from "./order-model";
import { OrderSummaryCard, ProductPicker, useOrderSync } from "./product-picker";

/**
 * Khối "Sản phẩm" trang chủ = bảng giá kiêm bảng chọn (mockup design/bang-gia-dat-hang.html):
 * tab lọc nhanh (dính mép trên khi cuộn), bảng chọn, tóm tắt dính bên phải (màn rộng).
 * Màn hẹp: tóm tắt nằm ở thanh dưới màn hình (MobileCtaBar) và trong form đặt hàng.
 */
/** Tên ngắn cho tab lọc: "Gà Đông Tảo biếu (sống)" → "Gà biếu". */
const shortName = (name: string) => name.replace(/\s*Đông Tảo/u, "").replace(/\s*\(.*\)$/u, "");

export function OrderPicker({ products }: { products: FormProduct[] }) {
  useOrderSync(products);
  const [active, setActive] = useState<string>("all");
  return (
    <>
      {products.length > 1 && (
        <nav
          aria-label="Đi tới sản phẩm"
          className="sticky top-(--header-h) z-20 -mx-(--gutter) mb-4 flex gap-2 overflow-x-auto border-b border-gray-200 bg-cream-50/95 px-(--gutter) py-2.5 backdrop-blur [scrollbar-width:none] lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:px-0 lg:backdrop-blur-none"
        >
          {[
            { code: "all", label: "Tất cả", href: "#san-pham" },
            ...products.map((p) => ({
              code: p.code,
              label: shortName(p.name),
              href: `#${pickerAnchor(p.code)}`,
            })),
          ].map((t) => (
            <a
              key={t.code}
              href={t.href}
              onClick={() => setActive(t.code)}
              className={cn(
                "inline-flex min-h-10 flex-none items-center rounded-full border px-4 text-sm font-semibold no-underline",
                active === t.code
                  ? "border-bordeaux-800 bg-bordeaux-800 text-cream-50"
                  : "border-gray-300 bg-white text-brown-700 hover:border-gold-500",
              )}
            >
              {t.label}
            </a>
          ))}
        </nav>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <ProductPicker products={products} />
        <div className="hidden lg:sticky lg:top-[calc(var(--header-h)+16px)] lg:block">
          <OrderSummaryCard products={products} mode="picker" />
        </div>
      </div>
    </>
  );
}
