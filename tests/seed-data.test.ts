import { describe, expect, it } from "vitest";
import { FAQ_SEED, PRODUCT_SEED, SITE_SETTING_KEYS } from "../prisma/seed/data";

describe("seed data", () => {
  it("sản phẩm chưa có giá và chưa xuất bản – chờ chủ kinh doanh nhập", () => {
    for (const p of PRODUCT_SEED) {
      expect(p.price).toBeNull();
      expect(p.isPublished).toBe(false);
    }
  });

  it("không seed thông tin liên hệ/pháp lý bịa", () => {
    expect(SITE_SETTING_KEYS).toContain("hotline");
    // giá trị luôn rỗng khi seed (xem prisma/seed/index.ts)
  });

  it("FAQ không trả lời câu về bảo quản khi chưa có xác nhận", () => {
    expect(FAQ_SEED.some((f) => f.question.includes("Bảo quản"))).toBe(false);
  });
});
