import { describe, expect, it } from "vitest";
import { readAttributionFromUrl } from "@/lib/attribution";
import { sanitizeParams } from "@/lib/tracking";

describe("tracking – không gửi dữ liệu cá nhân vào analytics", () => {
  it("loại giá trị giống số điện thoại / email", () => {
    expect(
      sanitizeParams({
        product: "GA_BIEU_SONG",
        location: "hero",
        quantity: 2,
        a: "0912345678",
        b: "+84 912 345 678",
        c: "0912.345.678",
        d: "x@y.vn",
        e: "",
        f: null,
      }),
    ).toEqual({ product: "GA_BIEU_SONG", location: "hero", quantity: 2 });
  });
});

describe("attribution", () => {
  it("đọc UTM, click id, trang đích; bỏ query của referrer", () => {
    const a = readAttributionFromUrl(
      new URL("https://site.vn/san-pham/x?utm_source=fb&utm_campaign=tet&gclid=abc&foo=1"),
      "https://facebook.com/post?id=secret",
    );
    expect(a).toEqual({
      utmSource: "fb",
      utmCampaign: "tet",
      gclid: "abc",
      referrer: "https://facebook.com/post",
      landingPath: "/san-pham/x",
    });
  });
  it("referrer cùng site hoặc không hợp lệ bị bỏ", () => {
    expect(readAttributionFromUrl(new URL("https://site.vn/"), "https://site.vn/a").referrer).toBeUndefined();
    expect(readAttributionFromUrl(new URL("https://site.vn/"), "not a url").referrer).toBeUndefined();
  });
});
