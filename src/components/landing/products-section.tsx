import { ProductCard } from "@/components/site/product-card";
import { SectionHeading } from "@/components/site/section-heading";
import type { LandingContent } from "@/modules/content/landing-content";
import type { ProductView } from "@/modules/product/server/queries";

export function ProductsSection({
  content,
  products,
}: {
  content: LandingContent<"products">;
  products: ProductView[];
}) {
  if (products.length === 0) return null;
  return (
    <section id="san-pham" className="section-y">
      <div className="container-page">
        <SectionHeading eyebrow={content.eyebrow} title={content.title} description={content.description} />
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4 xl:gap-5">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
