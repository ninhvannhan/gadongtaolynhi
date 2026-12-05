import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getServerEnv } from "@/lib/env";
import { listVisiblePages } from "@/modules/content/server/queries";
import { listProducts } from "@/modules/product/server/queries";

/** sitemap.xml – chỉ trang ĐÃ XUẤT BẢN (không dùng chế độ xem trước), lastModified thật từ DB. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection(); // dựng theo request: build không cần DB/biến môi trường runtime
  const base = getServerEnv().SITE_URL.replace(/\/$/, "");
  const [products, pages] = await Promise.all([listProducts(false), listVisiblePages(false)]);
  return [
    { url: `${base}/` },
    ...products.map((p) => ({ url: `${base}/san-pham/${p.slug}`, lastModified: p.updatedAt })),
    ...pages.map((p) => ({ url: `${base}/${p.slug}`, lastModified: p.updatedAt })),
  ];
}
