import { describe, expect, it } from "vitest";
import { effectiveShippingCategory, PRODUCT_CATALOG, PRODUCT_CODES } from "./catalog";

describe("catalog", () => {
  it("đúng 4 sản phẩm theo nghiệp vụ đã chốt", () => {
    expect(PRODUCT_CODES).toHaveLength(4);
    expect(PRODUCT_CATALOG.map((p) => p.slug)).toEqual([
      "ga-dong-tao-u-muoi",
      "ga-dong-tao-bieu-song",
      "chan-ga-dong-tao-u-muoi",
      "chan-ga-dong-tao-tuoi",
    ]);
  });

  it("chỉ Gà Đông Tảo biếu (sống) có dịch vụ làm thịt hộ", () => {
    expect(PRODUCT_CATALOG.filter((p) => p.supportsButcherService).map((p) => p.code)).toEqual([
      "GA_BIEU_SONG",
    ]);
  });

  it("gà làm thịt hộ đổi sang nhóm vận chuyển đã sơ chế", () => {
    expect(effectiveShippingCategory("GA_BIEU_SONG", "LIVE")).toBe("LIVE_CHICKEN");
    expect(effectiveShippingCategory("GA_BIEU_SONG", "BUTCHER")).toBe("BUTCHERED_RAW");
    expect(effectiveShippingCategory("CHAN_GA_TUOI", null)).toBe("FRESH_FEET");
  });
});
