import "server-only";
import type { Metadata } from "next";
import { getSeoOverride } from "@/modules/content/server/queries";
import { getSiteContext } from "./site";

/**
 * Metadata trang: giá trị mặc định sinh từ dữ liệu, Admin ghi đè qua bảng seo_metadata (FR-CM06).
 * Canonical luôn tuyệt đối theo SITE_URL, không kèm query (bỏ UTM).
 */
export async function buildPageMetadata(
  path: string,
  defaults: { title: Metadata["title"]; description?: string; noindex?: boolean },
): Promise<Metadata> {
  const [ctx, override] = await Promise.all([getSiteContext(), getSeoOverride(path)]);
  const description = override?.description ?? defaults.description;
  const noindex = !ctx.allowIndex || defaults.noindex || override?.noindex;
  const canonical = override?.canonical ?? (path === "/" ? `${ctx.siteUrl}/` : `${ctx.siteUrl}${path}`);
  const title = override?.title ? { absolute: override.title } : defaults.title;
  return {
    title,
    description,
    alternates: { canonical },
    robots: noindex ? { index: false, follow: !defaults.noindex } : { index: true, follow: true },
    openGraph: {
      type: "website",
      locale: "vi_VN",
      siteName: ctx.siteName,
      url: canonical,
      title: typeof title === "string" ? title : title && "absolute" in title ? title.absolute : undefined,
      description,
    },
  };
}

// ---------------------------------------------------------------- JSON-LD (seo-strategy.md §5)
export function websiteJsonLd(name: string, url: string) {
  return { "@context": "https://schema.org", "@type": "WebSite", name, url: `${url}/`, inLanguage: "vi-VN" };
}

/** Chỉ truyền FAQ đã PUBLISHED và đang hiển thị trên trang. */
export function faqPageJsonLd(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

export function breadcrumbJsonLd(siteUrl: string, items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: `${siteUrl}${it.path}`,
    })),
  };
}
