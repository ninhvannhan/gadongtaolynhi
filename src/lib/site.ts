import "server-only";
import { cache } from "react";
import type { ContactInfo } from "@/components/site/contact";
import { getSiteSettings } from "@/modules/content/server/queries";
import { FALLBACK_SITE_NAME, type SiteSettings } from "@/modules/content/site-settings";
import { getServerEnv } from "./env";

export interface SiteContext {
  settings: SiteSettings;
  siteName: string;
  contact: ContactInfo;
  preview: boolean;
  siteUrl: string;
  allowIndex: boolean;
}

/** Ngữ cảnh dùng chung cho mọi trang public, gom 1 lần / request. */
export const getSiteContext = cache(async (): Promise<SiteContext> => {
  const env = getServerEnv();
  const settings = await getSiteSettings();
  const siteName = settings.brandName ?? FALLBACK_SITE_NAME;
  return {
    settings,
    siteName,
    contact: {
      siteName,
      hasBrand: !!settings.brandName,
      hotline: settings.hotline,
      zaloUrl: settings.zaloUrl,
    },
    preview: env.CONTENT_PREVIEW,
    siteUrl: env.SITE_URL.replace(/\/$/, ""),
    allowIndex: env.ROBOTS_ALLOW_INDEX,
  };
});
