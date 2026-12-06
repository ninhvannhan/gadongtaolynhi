import { ArrowRight, Leaf, MessageCircle, PackageCheck, Phone } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { redirectIfConfigured } from "@/lib/redirects";
import { FaqList } from "@/components/landing/faq-section";
import { Breadcrumb } from "@/components/site/breadcrumb";
import { ImagePlaceholder } from "@/components/site/image-placeholder";
import { JsonLd } from "@/components/site/json-ld";
import { PriceTag } from "@/components/site/price-tag";
import { ProductBadges } from "@/components/site/product-badges";
import { TextBlocks } from "@/components/site/text-blocks";
import { VariantPriceList } from "@/components/site/variant-price-list";
import { ViewItemTracker } from "@/components/site/view-item-tracker";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { breadcrumbJsonLd, buildPageMetadata, faqPageJsonLd } from "@/lib/seo";
import { getSiteContext } from "@/lib/site";
import { listFaqs, listVisiblePages } from "@/modules/content/server/queries";
import { SERVICE_TYPE_OPTIONS } from "@/modules/inquiry/domain/butcher-service";
import { BUTCHER_SERVICE_DESCRIPTION } from "@/modules/inquiry/domain/service-rules";
import { getProductBySlug, listProducts } from "@/modules/product/server/queries";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { preview } = await getSiteContext();
  const product = await getProductBySlug(slug, preview);
  if (!product) return {};
  return buildPageMetadata(`/san-pham/${product.slug}`, {
    title: product.name,
    description:
      product.shortDescription ??
      (product.supportsButcherService
        ? `${product.name}: nhận gà sống hoặc làm thịt hộ miễn phí – làm sạch, không chế biến, hút chân không nguyên con. Nhân viên gọi xác nhận trước khi giao.`
        : `${product.name}: giá niêm yết, nhân viên gọi xác nhận giá, phí vận chuyển và khả năng giao trước khi chuẩn bị hàng.`),
  });
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const ctx = await getSiteContext();
  const product = await getProductBySlug(slug, ctx.preview);
  if (!product) {
    await redirectIfConfigured(`/san-pham/${decodeURIComponent(slug)}`);
    notFound();
  }

  const [all, faqs, pages] = await Promise.all([
    listProducts(ctx.preview),
    listFaqs(product.id, ctx.preview),
    listVisiblePages(ctx.preview),
  ]);
  const related = all.filter((p) => p.id !== product.id);
  const processPage = pages.find((p) => p.slug === "quy-trinh-so-che");
  const orderHref = `/?sp=${product.slug}#dat-hang`;

  const specs = [
    { label: "Quy cách", value: product.specification },
    { label: "Bảo quản", value: product.storageInfo },
    { label: "Vận chuyển", value: product.shippingInfo },
  ].filter((s): s is { label: string; value: string } => !!s.value);

  const publishedFaqs = faqs.filter((f) => f.isPublished);
  const path = `/san-pham/${product.slug}`;

  return (
    <div className="container-page">
      <JsonLd
        data={breadcrumbJsonLd(ctx.siteUrl, [
          { name: "Trang chủ", path: "/" },
          { name: "Sản phẩm", path: "/#san-pham" },
          { name: product.name, path },
        ])}
      />
      {/* Product/Offer JSON-LD chỉ xuất khi có ảnh thật + giá (seo-strategy.md §5) – chờ thư viện ảnh Phase 5. */}
      {publishedFaqs.length > 0 && <JsonLd data={faqPageJsonLd(publishedFaqs)} />}
      <ViewItemTracker code={product.code} name={product.name} price={product.price} />

      <Breadcrumb
        items={[
          { name: "Trang chủ", href: "/" },
          { name: "Sản phẩm", href: "/#san-pham" },
          { name: product.name },
        ]}
      />

      <div className="grid grid-cols-1 gap-10 pb-(--section-y) lg:grid-cols-[1.05fr_.95fr] lg:gap-16">
        <div className="lg:sticky lg:top-[calc(var(--header-h)+24px)] lg:self-start">
          <ImagePlaceholder ratio="1 / 1" label={`Ảnh ${product.name} – sẽ cập nhật ảnh thật`} />
        </div>

        <div className="grid min-w-0 grid-cols-1 content-start gap-5">
          <ProductBadges
            kind={product.kind}
            supportsButcherService={product.supportsButcherService}
            isPublic={product.isPublic}
          />
          <h1 className="text-h2">{product.name}</h1>
          {product.shortDescription && <p className="text-lead text-brown-600">{product.shortDescription}</p>}

          <div className="rounded-md border border-gold-200 bg-white p-5">
            <PriceTag
              price={product.price}
              unit={product.priceUnit}
              note={product.priceNote}
              from={product.variants.length > 1}
              size="lg"
            />
            {product.variants.length > 1 && (
              <div className="mt-4 border-t border-gold-200 pt-1">
                <h2 className="sr-only">Các loại và giá</h2>
                <VariantPriceList variants={product.variants} unit={product.priceUnit} />
              </div>
            )}
            <p className="mt-3 text-sm text-brown-600">
              Nhân viên sẽ gọi xác nhận giá, phí vận chuyển và khả năng giao trước khi chuẩn bị hàng. Bạn chưa
              phải thanh toán khi gửi yêu cầu.
            </p>
          </div>

          {product.supportsButcherService && (
            <div className="grid gap-3">
              <h2 className="font-sans text-[1.05rem] font-bold">Hai hình thức nhận</h2>
              <div className="grid grid-cols-[44px_1fr] gap-4 rounded-md border border-gray-200 bg-white p-4">
                <span className="grid size-11 place-items-center rounded-full bg-cream-100 text-bordeaux-700">
                  <Leaf className="size-5" strokeWidth={1.6} aria-hidden />
                </span>
                <div>
                  <h3 className="font-sans text-[1.05rem] font-bold">{SERVICE_TYPE_OPTIONS.LIVE.label}</h3>
                  <p className="mt-0.5 text-sm text-brown-600">{SERVICE_TYPE_OPTIONS.LIVE.hint}.</p>
                </div>
              </div>
              <div className="grid grid-cols-[44px_1fr] gap-4 rounded-md border border-bordeaux-700 bg-[#FFFCFA] p-4">
                <span className="grid size-11 place-items-center rounded-full bg-cream-100 text-bordeaux-700">
                  <PackageCheck className="size-5" strokeWidth={1.6} aria-hidden />
                </span>
                <div>
                  <h3 className="font-sans text-[1.05rem] font-bold">Làm thịt hộ miễn phí</h3>
                  <p className="mt-0.5 text-sm text-brown-600">{BUTCHER_SERVICE_DESCRIPTION}</p>
                  <p className="mt-1 text-sm font-semibold text-success-700">Phí dịch vụ: 0đ</p>
                </div>
              </div>
            </div>
          )}

          <div className="grid gap-3">
            <a
              href={orderHref}
              data-track="click_order"
              data-loc="product_page"
              data-order={product.code}
              className={buttonVariants({ size: "lg", block: true })}
            >
              Đặt hàng sản phẩm này <ArrowRight aria-hidden />
            </a>
            {(ctx.contact.hotline || ctx.contact.zaloUrl) && (
              <div className="grid grid-cols-2 gap-3">
                {ctx.contact.hotline && (
                  <a
                    href={`tel:${ctx.contact.hotline.tel}`}
                    data-track="click_phone"
                    data-loc="product_page"
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      !ctx.contact.zaloUrl && "col-span-2",
                    )}
                  >
                    <Phone aria-hidden /> Gọi tư vấn
                  </a>
                )}
                {ctx.contact.zaloUrl && (
                  <a
                    href={ctx.contact.zaloUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-track="click_zalo"
                    data-loc="product_page"
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      !ctx.contact.hotline && "col-span-2",
                    )}
                  >
                    <MessageCircle aria-hidden /> Nhắn Zalo
                  </a>
                )}
              </div>
            )}
          </div>

          {specs.length > 0 && (
            <table className="w-full border-collapse text-[0.95rem]">
              <caption className="sr-only">Thông tin sản phẩm</caption>
              <tbody>
                {specs.map((s) => (
                  <tr key={s.label} className="border-b border-gray-200 align-top">
                    <th scope="row" className="w-[38%] py-3 text-left font-medium text-brown-600">
                      {s.label}
                    </th>
                    <td className="py-3 whitespace-pre-line">{s.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {product.description && (
            <div>
              <h2 className="mb-4 text-[1.6rem]">Mô tả</h2>
              <TextBlocks text={product.description} className="max-w-[72ch]" />
            </div>
          )}

          {product.supportsButcherService && processPage && (
            <a href={`/${processPage.slug}`} className="font-semibold text-bordeaux-700">
              Xem quy trình sơ chế →
            </a>
          )}
        </div>
      </div>

      {faqs.length > 0 && (
        <section className="pb-(--section-y)" aria-labelledby="product-faq">
          <h2 id="product-faq" className="mb-8 text-center">
            Hỏi đáp về {product.name}
          </h2>
          <FaqList items={faqs} />
        </section>
      )}

      {related.length > 0 && (
        <section className="pb-(--section-y)" aria-labelledby="related">
          <h2 id="related" className="mb-6 text-[1.6rem]">
            Sản phẩm khác
          </h2>
          <ul className="grid gap-4 sm:grid-cols-3">
            {related.map((p) => (
              <li key={p.id}>
                <a
                  href={`/san-pham/${p.slug}`}
                  className="grid grid-cols-[64px_1fr] items-center gap-4 rounded-md border border-gray-200 bg-white p-3 no-underline hover:border-gold-500"
                >
                  <ImagePlaceholder compact ratio="1 / 1" label="" className="rounded-sm" />
                  <span>
                    <span className="block leading-[1.3] font-semibold">{p.name}</span>
                    <span className="text-sm text-brown-600">Xem chi tiết →</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
