import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { ProductView } from "@/modules/product/server/queries";
import { ImagePlaceholder } from "./image-placeholder";
import { PriceTag } from "./price-tag";
import { ProductBadges } from "./product-badges";
import { VariantPriceList } from "./variant-price-list";

/** Card sản phẩm trên Landing (FR-L04, FR-L05). Nút "Đặt hàng" chỉ chọn sẵn sản phẩm trong form. */
export function ProductCard({ product }: { product: ProductView }) {
  const href = `/san-pham/${product.slug}`;
  const specs: { label: string; value: string }[] = [];
  if (product.supportsButcherService) specs.push({ label: "Hình thức nhận", value: "Sống / Làm thịt hộ" });
  if (product.specification && !product.supportsButcherService)
    specs.push({ label: "Quy cách", value: product.specification });
  if (product.storageInfo) specs.push({ label: "Bảo quản", value: product.storageInfo });

  return (
    <article
      className={cn(
        "flex flex-col overflow-hidden rounded-lg border bg-white lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] transition-[box-shadow,transform] duration-200 ease-soft hover:-translate-y-0.5 hover:shadow-md",
        product.supportsButcherService
          ? "border-gold-500 shadow-[0_0_0_1px_var(--color-gold-200)]"
          : "border-gray-200",
      )}
    >
      <div className="relative lg:min-h-full">
        <ImagePlaceholder className="rounded-none border-0 border-b lg:h-full lg:aspect-auto! lg:border-r lg:border-b-0" />
        <div className="absolute top-3 left-3">
          <ProductBadges
            kind={product.kind}
            supportsButcherService={product.supportsButcherService}
            isPublic={product.isPublic}
          />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="text-[1.3rem]">
          <a href={href} className="no-underline hover:text-bordeaux-700">
            {product.name}
          </a>
        </h3>
        {product.shortDescription && (
          <p className="text-[0.95rem] text-brown-600">{product.shortDescription}</p>
        )}
        {specs.length > 0 && (
          <dl className="grid gap-1 border-y border-gray-200 py-3 text-sm text-brown-700">
            {specs.map((s) => (
              <div key={s.label} className="flex justify-between gap-3">
                <dt className="text-gray-500">{s.label}</dt>
                <dd className="line-clamp-2 text-right font-medium">{s.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <PriceTag
          price={product.price}
          unit={product.priceUnit}
          from={product.variants.length > 1}
          note={product.supportsButcherService ? "Phí làm thịt hộ: 0đ" : product.priceNote}
        />
        {product.variants.length > 1 && (
          <VariantPriceList
            variants={product.variants}
            unit={product.priceUnit}
            compact
            className="border-t border-gray-200"
          />
        )}
        <div className="mt-auto grid grid-cols-2 gap-2 pt-2">
          <a href={href} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "px-3")}>
            Xem chi tiết
          </a>
          <a
            href="#dat-hang"
            data-order={product.code}
            data-track="click_order"
            data-loc="product_card"
            className={cn(buttonVariants({ size: "sm" }), "px-3")}
          >
            Đặt hàng
          </a>
        </div>
      </div>
    </article>
  );
}
