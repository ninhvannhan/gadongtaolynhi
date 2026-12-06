import type { Metadata } from "next";
import { Fragment } from "react";
import { AboutSection } from "@/components/landing/about-section";
import { ButcherSection } from "@/components/landing/butcher-section";
import {
  OriginProcessSection,
  PackagingSection,
  ReasonsSection,
} from "@/components/landing/content-sections";
import { FaqSection } from "@/components/landing/faq-section";
import { HeroSection } from "@/components/landing/hero-section";
import { OrderSection } from "@/components/landing/order-section";
import { ProductsSection } from "@/components/landing/products-section";
import { JsonLd } from "@/components/site/json-ld";
import { buildPageMetadata, faqPageJsonLd, websiteJsonLd } from "@/lib/seo";
import { getSiteContext } from "@/lib/site";
import { getLandingSections, listFaqs, listVisiblePages } from "@/modules/content/server/queries";
import { listProvinces } from "@/modules/location/server/queries";
import { listProducts } from "@/modules/product/server/queries";

export async function generateMetadata(): Promise<Metadata> {
  const { siteName } = await getSiteContext();
  return buildPageMetadata("/", {
    title: { absolute: siteName === "Gà Đông Tảo" ? "Gà Đông Tảo" : `${siteName} – Gà Đông Tảo` },
    description:
      "Gà Đông Tảo biếu sống, gà ủ muối, chân gà ủ muối và chân gà tươi. Làm thịt hộ miễn phí – làm sạch, không chế biến, hút chân không nguyên con.",
  });
}

export default async function LandingPage() {
  const ctx = await getSiteContext();
  const [sections, products, faqs, provinces, pages] = await Promise.all([
    getLandingSections(),
    listProducts(ctx.preview),
    listFaqs(null, ctx.preview),
    listProvinces(),
    listVisiblePages(ctx.preview),
  ]);
  const privacy = pages.find((p) => p.slug === "chinh-sach-bao-mat");
  const formProducts = products.map((p) => ({
    code: p.code,
    slug: p.slug,
    name: p.name,
    price: p.price,
    priceUnit: p.priceUnit,
    minQuantity: p.minQuantity,
    maxQuantity: p.maxQuantity,
    supportsButcherService: p.supportsButcherService,
    variants: p.variants,
  }));

  return (
    <>
      <JsonLd data={websiteJsonLd(ctx.siteName, ctx.siteUrl)} />
      {sections.map((s) => {
        switch (s.key) {
          case "hero":
            return <HeroSection key={s.key} content={s.content} />;
          case "about":
            return <AboutSection key={s.key} content={s.content} />;
          case "products":
            return <ProductsSection key={s.key} content={s.content} products={products} />;
          case "butcher_service":
            return (
              <ButcherSection
                key={s.key}
                content={s.content}
                product={products.find((p) => p.supportsButcherService)}
              />
            );
          case "origin_process":
            return <OriginProcessSection key={s.key} content={s.content} />;
          case "packaging":
            return <PackagingSection key={s.key} content={s.content} />;
          case "reasons":
            return <ReasonsSection key={s.key} content={s.content} />;
          case "faq": {
            const published = faqs.filter((f) => f.isPublished);
            return (
              <Fragment key={s.key}>
                {published.length > 0 && <JsonLd data={faqPageJsonLd(published)} />}
                <FaqSection eyebrow={s.content.eyebrow} title={s.content.title} items={faqs} />
              </Fragment>
            );
          }
          case "order_form":
            return (
              <OrderSection
                key={s.key}
                content={s.content}
                products={formProducts}
                provinces={provinces}
                contact={ctx.contact}
                workingHours={ctx.settings.workingHours}
                consentName={ctx.settings.brandName ?? "chúng tôi"}
                privacyHref={privacy ? `/${privacy.slug}` : undefined}
                pickerInForm={!sections.some((x) => x.key === "products")}
              />
            );
          // gallery: cần ảnh thật từ thư viện media (Phase 5) – chưa có ảnh thì ẩn.
          default:
            return null;
        }
      })}
    </>
  );
}
