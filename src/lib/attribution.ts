/**
 * Ghi nhận nguồn khách (UTM, click id, referrer, trang đích) ở lần vào đầu tiên của phiên,
 * gửi kèm form để server suy ra `source` (docs/conversion-tracking.md §4). Không chứa dữ liệu cá nhân.
 */
const KEY = "gdt_attribution";

export interface Attribution {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
  gclid?: string;
  fbclid?: string;
  referrer?: string;
  landingPath?: string;
}

const PARAMS: [keyof Attribution, string][] = [
  ["utmSource", "utm_source"],
  ["utmMedium", "utm_medium"],
  ["utmCampaign", "utm_campaign"],
  ["utmTerm", "utm_term"],
  ["utmContent", "utm_content"],
  ["gclid", "gclid"],
  ["fbclid", "fbclid"],
];

export function readAttributionFromUrl(url: URL, referrer: string): Attribution {
  const a: Attribution = {};
  for (const [field, param] of PARAMS) {
    const v = url.searchParams.get(param)?.trim();
    if (v) a[field] = v.slice(0, 300);
  }
  if (referrer) {
    try {
      const ref = new URL(referrer);
      // Bỏ query của referrer: có thể chứa dữ liệu của trang khác.
      if (ref.host !== url.host) a.referrer = `${ref.origin}${ref.pathname}`.slice(0, 500);
    } catch {
      /* referrer không hợp lệ */
    }
  }
  a.landingPath = url.pathname.slice(0, 300);
  return a;
}

/** Lưu lần đầu trong phiên; lần sau chỉ ghi đè khi URL có tham số chiến dịch mới. */
export function captureAttribution(): void {
  try {
    const current = readAttributionFromUrl(new URL(window.location.href), document.referrer);
    const hasCampaign = PARAMS.some(([f]) => current[f]);
    if (!sessionStorage.getItem(KEY) || hasCampaign) sessionStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* sessionStorage bị chặn – bỏ qua */
  }
}

export function getAttribution(): Attribution {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as Attribution;
  } catch {
    return {};
  }
}
