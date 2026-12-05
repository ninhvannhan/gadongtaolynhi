import { describe, expect, it } from "vitest";
import { parseHotline, parseSiteSettings, parseZaloUrl } from "@/modules/content/site-settings";

describe("site_settings – không có giá trị bịa, sai định dạng thì coi như chưa có", () => {
  it("bảng rỗng → mọi thông tin liên hệ đều trống", () => {
    const s = parseSiteSettings([]);
    expect(s.brandName).toBeUndefined();
    expect(s.hotline).toBeUndefined();
    expect(s.zaloUrl).toBeUndefined();
    expect(s.socialLinks).toEqual([]);
    expect(s.gtmId).toBeUndefined();
  });
  it("hotline hợp lệ → href tel: chỉ chứa chữ số", () => {
    expect(parseHotline("0912 345 678")).toEqual({ display: "0912 345 678", tel: "0912345678" });
    expect(parseHotline("1900.1234")?.tel).toBe("19001234");
  });
  it("hotline sai → bỏ", () => {
    for (const v of ["", "abc", "123", "0912345678901234", null, 912345678])
      expect(parseHotline(v)).toBeUndefined();
  });
  it("Zalo chỉ nhận https://zalo.me", () => {
    expect(parseZaloUrl("https://zalo.me/0912345678")).toBe("https://zalo.me/0912345678");
    expect(parseZaloUrl("http://zalo.me/0912345678")).toBeUndefined();
    expect(parseZaloUrl("https://evil.example/zalo.me")).toBeUndefined();
    expect(parseZaloUrl("javascript:alert(1)")).toBeUndefined();
  });
  it("GTM ID phải đúng định dạng; mạng xã hội chỉ https", () => {
    const s = parseSiteSettings([
      { key: "gtm_id", value: "GTM-ABC123", isConfirmed: false },
      {
        key: "social_links",
        value: { facebook: "https://facebook.com/x", tiktok: "http://t.co/x", other: "https://x.y" },
        isConfirmed: true,
      },
    ]);
    expect(s.gtmId).toBe("GTM-ABC123");
    expect(s.socialLinks).toEqual([{ label: "Facebook", url: "https://facebook.com/x" }]);
    expect(s.confirmed.has("social_links")).toBe(true);
    expect(
      parseSiteSettings([{ key: "gtm_id", value: "<script>", isConfirmed: false }]).gtmId,
    ).toBeUndefined();
  });
});
