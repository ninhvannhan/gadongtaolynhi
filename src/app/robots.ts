import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getServerEnv } from "@/lib/env";

/** robots.txt theo môi trường: chỉ cho index khi ROBOTS_ALLOW_INDEX=true (production đã sẵn sàng). */
export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  const env = getServerEnv();
  const base = env.SITE_URL.replace(/\/$/, "");
  if (!env.ROBOTS_ALLOW_INDEX) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/cam-on"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
