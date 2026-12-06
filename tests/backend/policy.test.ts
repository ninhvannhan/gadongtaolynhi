import { describe, expect, it } from "vitest";
import {
  afterFailedLogin,
  checkPasswordPolicy,
  isLocked,
  LOCK_DURATION_MS,
  MAX_FAILED_LOGINS,
  sessionExpiry,
} from "@/modules/auth/domain/policy";
import { formatNewInquiry, retryDelayMs } from "@/modules/notification/domain";
import { clientIp, isSameOriginRequest, saltedHash } from "@/lib/request";

describe("chính sách mật khẩu", () => {
  it.each([
    ["ngan", "TOO_SHORT"],
    ["x".repeat(129) + "Ab1", "TOO_LONG"],
    ["chu.co.so@vd.vn", "SAME_AS_EMAIL"],
    ["chu.co.so123", null],
    ["Password1234", "TOO_COMMON"],
    ["aaaaaaaaaaaaaa", "TOO_COMMON"],
    ["Mat-khau-rat-dai-2026", null],
  ])("%s → %s", (pw, expected) => {
    expect(checkPasswordPolicy(pw, "chu.co.so@vd.vn")).toBe(expected);
  });
});

describe("khóa tài khoản", () => {
  it("khóa ở lần sai thứ 10 và đặt lại bộ đếm", () => {
    const now = new Date(0);
    expect(afterFailedLogin(0, now)).toEqual({ failedLoginCount: 1, lockedUntil: null });
    const locked = afterFailedLogin(MAX_FAILED_LOGINS - 1, now);
    expect(locked.failedLoginCount).toBe(0);
    expect(locked.lockedUntil?.getTime()).toBe(LOCK_DURATION_MS);
    expect(isLocked(locked.lockedUntil, new Date(LOCK_DURATION_MS - 1))).toBe(true);
    expect(isLocked(locked.lockedUntil, new Date(LOCK_DURATION_MS))).toBe(false);
  });
  it("hạn phiên: min(lần cuối + 7 ngày, đăng nhập + 30 ngày)", () => {
    const d = (n: number) => new Date(n * 86_400_000);
    expect(sessionExpiry(d(0), d(0))).toEqual(d(7));
    expect(sessionExpiry(d(0), d(28))).toEqual(d(30));
  });
});

describe("thông báo Admin", () => {
  it("không chứa dữ liệu khách, có nhãn xem trước", () => {
    const m = formatNewInquiry({
      type: "NEW_INQUIRY",
      inquiryCode: "GDT-261205-ABCD",
      items: [{ productName: "Gà Đông Tảo biếu (sống)", quantity: 2, serviceLabel: "Làm thịt hộ" }],
      source: "DIRECT",
      adminUrl: "https://x.test/admin/yeu-cau/GDT-261205-ABCD",
      preview: true,
    });
    expect(m.subject).toBe("[XEM TRƯỚC] Yêu cầu đặt hàng mới GDT-261205-ABCD");
    expect(m.text).toContain("• Gà Đông Tảo biếu (sống) × 2 – Làm thịt hộ");
  });
  it("giãn cách thử lại 1, 2, 4, 8 phút", () => {
    expect([1, 2, 3, 4].map(retryDelayMs)).toEqual([60_000, 120_000, 240_000, 480_000]);
  });
});

describe("request", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  it("chỉ tin header IP khi TRUST_PROXY", () => {
    const headers = h({ "x-real-ip": "1.2.3.4", "x-forwarded-for": "5.6.7.8, 9.9.9.9" });
    expect(clientIp(headers, false)).toBeNull();
    expect(clientIp(headers, true)).toBe("1.2.3.4");
    expect(clientIp(h({ "x-forwarded-for": "5.6.7.8, 9.9.9.9" }), true)).toBe("5.6.7.8");
    // Cloudflare: chỉ tin CF-Connecting-IP, bỏ qua X-Forwarded-For do khách tự gửi.
    expect(clientIp(h({ "cf-connecting-ip": "7.7.7.7", "x-forwarded-for": "6.6.6.6" }), "cloudflare")).toBe(
      "7.7.7.7",
    );
    expect(clientIp(h({ "x-forwarded-for": "6.6.6.6" }), "cloudflare")).toBeNull();
  });
  it("hash có salt, không chứa giá trị gốc", () => {
    const a = saltedHash("0912345678", "salt-1");
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(a).not.toBe(saltedHash("0912345678", "salt-2"));
  });
  it("chặn request cross-site", () => {
    const site = "https://gadongtao.vn";
    expect(
      isSameOriginRequest(h({ origin: "https://gadongtao.vn", "sec-fetch-site": "same-origin" }), site),
    ).toBe(true);
    expect(
      isSameOriginRequest(h({ origin: "https://evil.example", "sec-fetch-site": "cross-site" }), site),
    ).toBe(false);
    expect(isSameOriginRequest(h({ origin: "https://evil.example" }), site)).toBe(false);
    expect(isSameOriginRequest(h({ origin: "http://localhost:3000", host: "localhost:3000" }), site)).toBe(
      true,
    );
  });
});
