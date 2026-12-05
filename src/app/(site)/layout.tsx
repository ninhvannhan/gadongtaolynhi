import type { ReactNode } from "react";
import { availableAnchors } from "@/components/landing/anchors";
import { buildNavLinks } from "@/components/site/contact";
import { CtaTracker } from "@/components/site/cta-tracker";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { MobileCtaBar } from "@/components/site/mobile-cta-bar";
import { PreviewBanner } from "@/components/site/preview-banner";
import { getSiteContext } from "@/lib/site";
import { getLandingSections, listFaqs, listVisiblePages } from "@/modules/content/server/queries";
import { listProducts } from "@/modules/product/server/queries";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const ctx = await getSiteContext();
  const [products, pages, sections, faqs] = await Promise.all([
    listProducts(ctx.preview),
    listVisiblePages(ctx.preview),
    getLandingSections(),
    listFaqs(null, ctx.preview),
  ]);
  const anchors = availableAnchors(sections, { products: products.length, faqs: faqs.length });
  const orderHref = anchors.has("dat-hang") ? "/#dat-hang" : undefined;

  return (
    <>
      <a
        href="#main"
        className="absolute top-2 -left-[999px] z-100 rounded-sm bg-bordeaux-700 px-3 py-2 text-white focus:left-2"
      >
        Bỏ qua tới nội dung
      </a>
      {ctx.preview && <PreviewBanner />}
      <Header contact={ctx.contact} nav={buildNavLinks(anchors)} orderHref={orderHref} />
      <main id="main">{children}</main>
      <Footer settings={ctx.settings} siteName={ctx.siteName} products={products} pages={pages} />
      <MobileCtaBar contact={ctx.contact} orderHref={orderHref} />
      <CtaTracker />
    </>
  );
}
