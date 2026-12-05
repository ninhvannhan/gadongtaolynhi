import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/site/breadcrumb";
import { JsonLd } from "@/components/site/json-ld";
import { Badge } from "@/components/ui/badge";
import { TextBlocks } from "@/components/site/text-blocks";
import { breadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { getSiteContext } from "@/lib/site";
import { redirectIfConfigured } from "@/lib/redirects";
import { getVisiblePage } from "@/modules/content/server/queries";

/** Trang nội dung chỉ có 1 cấp (/gioi-thieu). Đường dẫn khác: kiểm tra chuyển hướng rồi 404. */
async function loadPage(segments: string[], preview: boolean) {
  if (segments.length !== 1 || !segments[0]) return null;
  return getVisiblePage(decodeURIComponent(segments[0]), preview);
}

type Props = { params: Promise<{ slug: string[] }> };

/**
 * Trang nội dung & chính sách (FR-P03, FR-CM09). Chưa xuất bản, chưa có nội dung, hoặc nội dung
 * nhạy cảm chưa được chủ xác nhận → 404 (FR-P05: không xuất bản trang rỗng).
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { preview } = await getSiteContext();
  const page = await loadPage(slug, preview);
  if (!page) return {};
  return buildPageMetadata(`/${page.slug}`, { title: page.title, noindex: !page.isPublic });
}

export default async function ContentPage({ params }: Props) {
  const { slug } = await params;
  const ctx = await getSiteContext();
  const page = await loadPage(slug, ctx.preview);
  if (!page) {
    await redirectIfConfigured("/" + slug.map(decodeURIComponent).join("/"));
    notFound();
  }

  return (
    <div className="container-page pb-(--section-y)">
      <JsonLd
        data={breadcrumbJsonLd(ctx.siteUrl, [
          { name: "Trang chủ", path: "/" },
          { name: page.title, path: `/${page.slug}` },
        ])}
      />
      <Breadcrumb items={[{ name: "Trang chủ", href: "/" }, { name: page.title }]} />
      <article className="max-w-[72ch]">
        {!page.isPublic && (
          <Badge tone="warning" className="mb-4">
            Bản nháp – chưa xuất bản
          </Badge>
        )}
        <h1 className="mb-8 text-h2">{page.title}</h1>
        <TextBlocks text={page.body} />
      </article>
    </div>
  );
}
