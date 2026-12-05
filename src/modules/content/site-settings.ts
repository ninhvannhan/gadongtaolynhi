/**
 * Đọc & kiểm tra site_settings (thông tin liên hệ, thương hiệu, tracking).
 * Giá trị rỗng hoặc sai định dạng → coi như CHƯA CÓ → nút/khối tương ứng tự ẩn (FR-C01, FR-C02).
 * Không bao giờ thay bằng giá trị mặc định bịa.
 */

export interface SiteSettings {
  brandName?: string;
  hotline?: { display: string; tel: string };
  zaloUrl?: string;
  email?: string;
  address?: string;
  workingHours?: string;
  serviceArea?: string;
  legalInfo?: string;
  socialLinks: { label: string; url: string }[];
  gtmId?: string;
  /** Khóa nào đã được chủ kinh doanh xác nhận (điều kiện xuất JSON-LD Organization). */
  confirmed: ReadonlySet<string>;
}

export interface RawSetting {
  key: string;
  value: unknown;
  isConfirmed: boolean;
}

function str(v: unknown, max = 300): string | undefined {
  if (typeof v !== "string") return undefined;
  const t = v.trim();
  return t && t.length <= max ? t : undefined;
}

/** Hotline: chấp nhận số di động, cố định, 1900/1800. Chỉ giữ chữ số cho href tel:. */
export function parseHotline(v: unknown): SiteSettings["hotline"] {
  const display = str(v, 30);
  if (!display || !/^[+\d][\d\s.()-]*$/.test(display)) return undefined;
  const digits = display.replace(/[^\d+]/g, "");
  const count = digits.replace(/\D/g, "").length;
  if (count < 8 || count > 12) return undefined;
  return { display, tel: digits };
}

export function parseZaloUrl(v: unknown): string | undefined {
  const s = str(v, 200);
  if (!s) return undefined;
  try {
    const u = new URL(s);
    return u.protocol === "https:" && (u.hostname === "zalo.me" || u.hostname.endsWith(".zalo.me"))
      ? u.toString()
      : undefined;
  } catch {
    return undefined;
  }
}

const SOCIAL_LABELS: Record<string, string> = {
  facebook: "Facebook",
  tiktok: "TikTok",
  youtube: "YouTube",
  instagram: "Instagram",
};

function parseSocialLinks(v: unknown): SiteSettings["socialLinks"] {
  if (!v || typeof v !== "object" || Array.isArray(v)) return [];
  const out: SiteSettings["socialLinks"] = [];
  for (const [k, raw] of Object.entries(v as Record<string, unknown>)) {
    const label = SOCIAL_LABELS[k];
    const url = str(raw, 300);
    if (!label || !url) continue;
    try {
      if (new URL(url).protocol === "https:") out.push({ label, url });
    } catch {
      /* bỏ qua URL sai */
    }
  }
  return out;
}

export function parseSiteSettings(rows: readonly RawSetting[]): SiteSettings {
  const m = new Map(rows.map((r) => [r.key, r.value]));
  const gtm = str(m.get("gtm_id"), 20);
  return {
    brandName: str(m.get("brand_name"), 80),
    hotline: parseHotline(m.get("hotline")),
    zaloUrl: parseZaloUrl(m.get("zalo_url")),
    email: str(m.get("email"), 120),
    address: str(m.get("address"), 300),
    workingHours: str(m.get("working_hours"), 120),
    serviceArea: str(m.get("service_area"), 300),
    legalInfo: str(m.get("legal_info"), 500),
    socialLinks: parseSocialLinks(m.get("social_links")),
    gtmId: gtm && /^GTM-[A-Z0-9]{4,12}$/.test(gtm) ? gtm : undefined,
    confirmed: new Set(rows.filter((r) => r.isConfirmed).map((r) => r.key)),
  };
}

/** Tên hiển thị khi chưa có tên thương hiệu: dùng tên sản phẩm, không bịa thương hiệu. */
export const FALLBACK_SITE_NAME = "Gà Đông Tảo";
