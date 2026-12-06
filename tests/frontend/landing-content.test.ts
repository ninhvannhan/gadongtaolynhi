import { describe, expect, it } from "vitest";
import { availableAnchors } from "@/components/landing/anchors";
import { LANDING_SECTION_KEYS, parseLandingContent } from "@/modules/content/landing-content";
import type { LandingSectionView } from "@/modules/content/server/queries";
import { LANDING_CONTENT_SEED, LANDING_SECTION_SEED } from "../../prisma/seed/data";

describe("nội dung Landing", () => {
  it("seed của mọi section đều hợp lệ theo schema", () => {
    for (const key of LANDING_SECTION_KEYS) {
      const r = parseLandingContent(key, LANDING_CONTENT_SEED[key]);
      expect(r.ok, `${key}: ${r.ok ? "" : r.error}`).toBe(true);
    }
    expect(LANDING_SECTION_SEED.map((s) => s.key).sort()).toEqual([...LANDING_SECTION_KEYS].sort());
  });

  it("nội dung sai cấu trúc bị từ chối (không render)", () => {
    expect(parseLandingContent("hero", { title: 123 }).ok).toBe(false);
  });

  it("menu chỉ trỏ tới section đang hiển thị", () => {
    const sections = LANDING_SECTION_KEYS.map((key) => {
      const r = parseLandingContent(key, LANDING_CONTENT_SEED[key]);
      if (!r.ok) throw new Error(r.error);
      return { key, content: r.data } as LandingSectionView;
    });
    const none = availableAnchors(sections, { products: 0, faqs: 0 });
    expect(none.has("san-pham")).toBe(false);
    expect(none.has("hoi-dap")).toBe(false);
    expect(none.has("quy-trinh")).toBe(false); // tabs rỗng trong seed – chưa có nội dung xác nhận
    expect(none.has("dat-hang")).toBe(true);
    const some = availableAnchors(sections, { products: 4, faqs: 3 });
    expect(some.has("san-pham") && some.has("hoi-dap")).toBe(true);
    expect(availableAnchors([], { products: 4, faqs: 3 }).has("dat-hang")).toBe(false);
    // "Liên hệ" trỏ tới footer – ẩn khi chưa có thông tin liên hệ nào.
    expect(availableAnchors(sections, { products: 4, faqs: 3, contact: false }).has("lien-he")).toBe(false);
    expect(availableAnchors(sections, { products: 4, faqs: 3, contact: true }).has("lien-he")).toBe(true);
  });
});
