import type { LandingSectionView } from "@/modules/content/server/queries";

/**
 * Anchor (#id) thực sự có trên Landing – cùng điều kiện ẩn/hiện với từng section,
 * để menu và nút CTA không trỏ vào section đang ẩn.
 */
export function availableAnchors(
  sections: readonly LandingSectionView[],
  counts: { products: number; faqs: number; contact?: boolean },
): Set<string> {
  // "Liên hệ" trỏ tới footer – chỉ hiện khi footer có ít nhất một thông tin liên hệ.
  const out = new Set<string>(counts.contact === false ? [] : ["lien-he"]);
  for (const s of sections) {
    switch (s.key) {
      case "about": {
        const c = s.content;
        if (c.title || c.lead || c.points.length || (c.origin.confirmed && c.origin.body))
          out.add("gioi-thieu");
        break;
      }
      case "products":
        if (counts.products > 0) out.add("san-pham");
        break;
      case "butcher_service":
        out.add("lam-thit-ho");
        break;
      case "origin_process":
        if (s.content.tabs.length) out.add("quy-trinh");
        break;
      case "packaging":
        if (s.content.columns.length || s.content.policyBody) out.add("dong-goi");
        break;
      case "faq":
        if (counts.faqs > 0) out.add("hoi-dap");
        break;
      case "order_form":
        out.add("dat-hang");
        break;
    }
  }
  return out;
}
