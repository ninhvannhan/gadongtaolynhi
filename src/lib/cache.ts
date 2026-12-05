import "server-only";
import { unstable_cache } from "next/cache";
import { connection } from "next/server";

/**
 * Cache dữ liệu đọc từ DB theo tag (D-026). Admin lưu → revalidateTag(tag) (Phase 5).
 * Trang render theo request (không prerender lúc build) nên build/Docker không cần DB.
 * Giá trị trả về phải serialize được JSON (không BigInt/Date/Set).
 */
export const CACHE_TAGS = {
  products: "products",
  settings: "site-settings",
  landing: "landing-sections",
  faqs: "faqs",
  pages: "pages",
  seo: "seo-metadata",
  locations: "locations",
} as const;

const DEFAULT_REVALIDATE_SECONDS = 300;

export function cachedQuery<A extends unknown[], R>(
  fn: (...args: A) => Promise<R>,
  key: string,
  tags: string[],
): (...args: A) => Promise<R> {
  const cached = unstable_cache(fn, [key], { tags, revalidate: DEFAULT_REVALIDATE_SECONDS });
  return async (...args: A) => {
    await connection();
    return cached(...args);
  };
}
