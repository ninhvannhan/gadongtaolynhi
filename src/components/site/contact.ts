/** Phần cài đặt liên hệ an toàn để truyền sang Client Component (JSON-safe). */
export interface ContactInfo {
  siteName: string;
  hasBrand: boolean;
  hotline?: { display: string; tel: string };
  zaloUrl?: string;
}

export interface NavLink {
  href: string;
  label: string;
  mobileOnly?: boolean;
}

/** Menu anchor trên Landing. `anchor` phải trùng id section; mục nào không có section thì không hiện. */
export const NAV_ITEMS = [
  { anchor: "san-pham", label: "Sản phẩm" },
  { anchor: "gioi-thieu", label: "Giới thiệu" },
  { anchor: "lam-thit-ho", label: "Làm thịt hộ miễn phí", mobileOnly: true },
  { anchor: "quy-trinh", label: "Quy trình" },
  { anchor: "hoi-dap", label: "Hỏi đáp", mobileOnly: true },
  { anchor: "lien-he", label: "Liên hệ" },
] as const;

export function buildNavLinks(availableAnchors: ReadonlySet<string>): NavLink[] {
  return NAV_ITEMS.filter((i) => availableAnchors.has(i.anchor)).map((i) => ({
    href: `/#${i.anchor}`,
    label: i.label,
    mobileOnly: "mobileOnly" in i ? i.mobileOnly : undefined,
  }));
}
