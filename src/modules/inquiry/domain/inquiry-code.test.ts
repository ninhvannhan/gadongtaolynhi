import { describe, expect, it } from "vitest";
import { generateInquiryCode, isInquiryCode, vnDateStamp } from "./inquiry-code";

describe("inquiry code", () => {
  it("dùng ngày theo giờ Việt Nam (UTC+7)", () => {
    // 2026-12-05 18:30 UTC = 2026-12-06 01:30 giờ VN
    expect(vnDateStamp(new Date("2026-12-05T18:30:00Z"))).toBe("261206");
    expect(vnDateStamp(new Date("2026-12-05T10:00:00Z"))).toBe("261205");
  });

  it("định dạng GDT-YYMMDD-XXXX, không có I L O U", () => {
    const code = generateInquiryCode(
      new Date("2026-12-05T03:00:00Z"),
      () => new Uint8Array([18, 19, 24, 27]),
    );
    expect(code).toBe("GDT-261205-JKRV");
    expect(isInquiryCode(code)).toBe(true);
  });

  it("sinh ngẫu nhiên hợp lệ", () => {
    for (let i = 0; i < 200; i++) expect(isInquiryCode(generateInquiryCode())).toBe(true);
  });

  it("từ chối mã sai", () => {
    expect(isInquiryCode("GDT-261205-ILOU")).toBe(false);
    expect(isInquiryCode("GDT-2612-ABCD")).toBe(false);
  });
});
