import { describe, expect, it } from "vitest";
import { attributeSource } from "./source";

describe("attributeSource", () => {
  it.each([
    [{ gclid: "abc" }, "GOOGLE_ADS"],
    [{ utmSource: "google", utmMedium: "cpc" }, "GOOGLE_ADS"],
    [{ utmSource: "facebook", utmMedium: "paid_social" }, "FACEBOOK_ADS"],
    [{ fbclid: "x", utmMedium: "cpc" }, "FACEBOOK_ADS"],
    [{ utmSource: "zalo", utmMedium: "social" }, "ZALO"],
    [{ referrer: "https://zalo.me/abc" }, "ZALO"],
    [{ utmSource: "facebook", utmMedium: "social" }, "FACEBOOK_ORGANIC"],
    [{ referrer: "https://l.facebook.com/" }, "FACEBOOK_ORGANIC"],
    [{ referrer: "https://www.google.com/" }, "GOOGLE_ORGANIC"],
    [{ referrer: "https://coccoc.com/search" }, "GOOGLE_ORGANIC"],
    [{ utmSource: "tiktok" }, "OTHER"],
    [{ referrer: "https://baomoi.com/x" }, "REFERRAL"],
    [{}, "DIRECT"],
    [{ referrer: "not a url" }, "DIRECT"],
  ] as const)("%j → %s", (input, expected) => {
    expect(attributeSource(input, "gadongtao.example")).toBe(expected);
  });

  it("referrer cùng site là DIRECT", () => {
    expect(attributeSource({ referrer: "https://gadongtao.example/san-pham" }, "gadongtao.example")).toBe(
      "DIRECT",
    );
  });
});
