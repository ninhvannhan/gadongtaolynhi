import "server-only";
import { CACHE_TAGS, cachedQuery } from "@/lib/cache";
import { db } from "@/lib/db";
import {
  isLandingSectionKey,
  type LandingContent,
  type LandingSectionKey,
  parseLandingContent,
} from "../landing-content";
import { isFaqVisible, isPageVisible } from "../publication";
import { parseSiteSettings, type RawSetting, type SiteSettings } from "../site-settings";

// ---------------------------------------------------------------- site settings
const loadSettingRows = cachedQuery(
  async (): Promise<RawSetting[]> =>
    db.siteSetting.findMany({ select: { key: true, value: true, isConfirmed: true } }),
  "site-settings:all",
  [CACHE_TAGS.settings],
);

export async function getSiteSettings(): Promise<SiteSettings> {
  return parseSiteSettings(await loadSettingRows());
}

// ---------------------------------------------------------------- landing sections
export type LandingSectionView = {
  [K in LandingSectionKey]: { key: K; content: LandingContent<K> };
}[LandingSectionKey];

const loadSections = cachedQuery(
  async () =>
    db.landingSection.findMany({
      where: { isVisible: true },
      orderBy: { sortOrder: "asc" },
      select: { key: true, content: true },
    }),
  "landing-sections:visible",
  [CACHE_TAGS.landing],
);

/** Section đang bật, đúng thứ tự Admin cấu hình. Nội dung sai cấu trúc → bỏ section và ghi log. */
export async function getLandingSections(): Promise<LandingSectionView[]> {
  const out: LandingSectionView[] = [];
  for (const row of await loadSections()) {
    if (!isLandingSectionKey(row.key)) continue;
    const parsed = parseLandingContent(row.key, row.content);
    if (!parsed.ok) {
      console.warn(`[landing] Bỏ qua section "${row.key}" do nội dung không hợp lệ: ${parsed.error}`);
      continue;
    }
    out.push({ key: row.key, content: parsed.data } as LandingSectionView);
  }
  return out;
}

// ---------------------------------------------------------------- FAQ
export interface FaqView {
  id: string;
  question: string;
  answer: string;
  isPublished: boolean;
}

const loadFaqs = cachedQuery(
  async (productId: string | null) =>
    await db.faq.findMany({
      where: { productId },
      orderBy: { sortOrder: "asc" },
      select: { id: true, question: true, answer: true, status: true },
    }),
  "faqs:by-product",
  [CACHE_TAGS.faqs],
);

export async function listFaqs(productId: string | null, preview: boolean): Promise<FaqView[]> {
  return (await loadFaqs(productId))
    .filter((f) => isFaqVisible(f.status, preview))
    .map((f) => ({
      id: f.id,
      question: f.question,
      answer: f.answer,
      isPublished: f.status === "PUBLISHED",
    }));
}

// ---------------------------------------------------------------- pages
export interface PageView {
  slug: string;
  title: string;
  body: string;
  isPublic: boolean;
  updatedAt: string;
}

const loadPages = cachedQuery(
  async () =>
    (await db.page.findMany({ orderBy: { slug: "asc" } })).map((p) => ({
      slug: p.slug,
      title: p.title,
      body: p.body,
      status: p.status,
      requiresOwnerConfirmation: p.requiresOwnerConfirmation,
      ownerConfirmedAt: p.ownerConfirmedAt?.toISOString() ?? null,
      updatedAt: p.updatedAt.toISOString(),
    })),
  "pages:all",
  [CACHE_TAGS.pages],
);

export async function listVisiblePages(preview: boolean): Promise<PageView[]> {
  return (await loadPages())
    .filter((p) => isPageVisible(p, preview))
    .map((p) => ({
      slug: p.slug,
      title: p.title,
      body: p.body,
      isPublic: isPageVisible(p, false),
      updatedAt: p.updatedAt,
    }));
}

export async function getVisiblePage(slug: string, preview: boolean): Promise<PageView | null> {
  return (await listVisiblePages(preview)).find((p) => p.slug === slug) ?? null;
}

// ---------------------------------------------------------------- SEO metadata
export interface SeoOverride {
  title: string | null;
  description: string | null;
  canonical: string | null;
  noindex: boolean;
}

const loadSeo = cachedQuery(
  async (): Promise<Record<string, SeoOverride>> => {
    const rows = await db.seoMetadata.findMany({
      select: { path: true, title: true, description: true, canonical: true, noindex: true },
    });
    return Object.fromEntries(rows.map(({ path, ...rest }) => [path, rest]));
  },
  "seo-metadata:all",
  [CACHE_TAGS.seo],
);

export async function getSeoOverride(path: string): Promise<SeoOverride | null> {
  return (await loadSeo())[path] ?? null;
}

// ---------------------------------------------------------------- Chuyển hướng do Admin cấu hình
const loadRedirects = cachedQuery(
  async (): Promise<Record<string, { to: string; status: number }>> => {
    const rows = await db.redirect.findMany({
      where: { isActive: true },
      select: { fromPath: true, toPath: true, statusCode: true },
    });
    return Object.fromEntries(rows.map((r) => [r.fromPath, { to: r.toPath, status: r.statusCode }]));
  },
  "redirects:active",
  [CACHE_TAGS.redirects],
);

/** Bỏ "/" cuối để /a/ và /a cùng khớp. */
export async function findRedirect(path: string): Promise<{ to: string; status: number } | null> {
  const p = path.length > 1 ? path.replace(/\/+$/, "") : path;
  return (await loadRedirects())[p] ?? null;
}
