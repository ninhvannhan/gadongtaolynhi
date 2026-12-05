/**
 * Suy ra nguồn khách từ UTM / click id / referrer (docs/api-specification.md §7).
 */
export const INQUIRY_SOURCES = [
  "GOOGLE_ORGANIC",
  "GOOGLE_ADS",
  "FACEBOOK_ADS",
  "FACEBOOK_ORGANIC",
  "ZALO",
  "DIRECT",
  "REFERRAL",
  "PHONE",
  "ZALO_CHAT",
  "OTHER",
] as const;
export type InquirySource = (typeof INQUIRY_SOURCES)[number];

export interface TrackingInfo {
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  referrer?: string | null;
  gclid?: string | null;
  fbclid?: string | null;
}

const PAID_MEDIUMS = new Set(["cpc", "ppc", "paid", "paid_social", "paidsocial", "cpm", "ads"]);
const FACEBOOK_SOURCES = new Set(["facebook", "fb", "meta", "instagram", "ig"]);
const SEARCH_HOSTS = [
  /(^|\.)google\./,
  /(^|\.)bing\.com$/,
  /(^|\.)coccoc\.com$/,
  /(^|\.)yahoo\./,
  /(^|\.)duckduckgo\.com$/,
];
const FACEBOOK_HOSTS = [
  /(^|\.)facebook\.com$/,
  /(^|\.)fb\.com$/,
  /(^|\.)instagram\.com$/,
  /^l\.facebook\.com$/,
  /^lm\.facebook\.com$/,
];
const ZALO_HOSTS = [/(^|\.)zalo\.me$/, /(^|\.)zaloapp\.com$/, /(^|\.)zalo\.vn$/];

function hostOf(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

export function attributeSource(t: TrackingInfo, siteHost?: string | null): InquirySource {
  const src = t.utmSource?.trim().toLowerCase() || "";
  const medium = t.utmMedium?.trim().toLowerCase() || "";
  const paid = PAID_MEDIUMS.has(medium);
  const ref = hostOf(t.referrer);

  if (t.gclid || (src === "google" && paid)) return "GOOGLE_ADS";
  if ((t.fbclid && paid) || (FACEBOOK_SOURCES.has(src) && paid)) return "FACEBOOK_ADS";
  if (src === "zalo" || (ref && ZALO_HOSTS.some((r) => r.test(ref)))) return "ZALO";
  if (FACEBOOK_SOURCES.has(src) || t.fbclid || (ref && FACEBOOK_HOSTS.some((r) => r.test(ref)))) {
    return "FACEBOOK_ORGANIC";
  }
  if (src === "google" || (ref && SEARCH_HOSTS.some((r) => r.test(ref)))) return "GOOGLE_ORGANIC";
  if (src) return "OTHER";
  if (ref && ref !== siteHost?.toLowerCase()) return "REFERRAL";
  return "DIRECT";
}

export const INQUIRY_SOURCE_LABELS: Record<InquirySource, string> = {
  GOOGLE_ORGANIC: "Google tự nhiên",
  GOOGLE_ADS: "Google Ads",
  FACEBOOK_ADS: "Facebook Ads",
  FACEBOOK_ORGANIC: "Facebook tự nhiên",
  ZALO: "Zalo",
  DIRECT: "Trực tiếp",
  REFERRAL: "Trang giới thiệu",
  PHONE: "Điện thoại (nhập tay)",
  ZALO_CHAT: "Chat Zalo (nhập tay)",
  OTHER: "Khác",
};
