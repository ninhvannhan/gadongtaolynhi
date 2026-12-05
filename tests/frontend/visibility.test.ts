import { describe, expect, it } from "vitest";
import { isFaqVisible, isPagePublic, isPageVisible } from "@/modules/content/publication";
import { isProductVisible, isPubliclyVisible } from "@/modules/product/domain/visibility";

describe("BR-P02 – hiển thị sản phẩm", () => {
  it("chỉ công khai khi đã xuất bản VÀ giá > 0", () => {
    expect(isPubliclyVisible({ isPublished: true, price: 450000n })).toBe(true);
    expect(isPubliclyVisible({ isPublished: true, price: 0 })).toBe(false);
    expect(isPubliclyVisible({ isPublished: true, price: null })).toBe(false);
    expect(isPubliclyVisible({ isPublished: false, price: 450000 })).toBe(false);
  });
  it("chế độ xem trước hiện cả sản phẩm chưa đủ điều kiện", () => {
    expect(isProductVisible({ isPublished: false, price: null }, true)).toBe(true);
    expect(isProductVisible({ isPublished: false, price: null }, false)).toBe(false);
  });
});

describe("FR-P05 – xuất bản trang nội dung", () => {
  const base = {
    status: "PUBLISHED" as const,
    body: "Nội dung",
    requiresOwnerConfirmation: false,
    ownerConfirmedAt: null,
  };
  it("trang đã xuất bản có nội dung thì công khai", () => expect(isPagePublic(base)).toBe(true));
  it("không bao giờ hiện trang rỗng, kể cả khi xem trước", () => {
    expect(isPagePublic({ ...base, body: "  " })).toBe(false);
    expect(isPageVisible({ ...base, status: "DRAFT", body: "" }, true)).toBe(false);
  });
  it("nội dung nhạy cảm cần chủ xác nhận trước khi công khai", () => {
    expect(isPagePublic({ ...base, requiresOwnerConfirmation: true })).toBe(false);
    expect(isPagePublic({ ...base, requiresOwnerConfirmation: true, ownerConfirmedAt: new Date() })).toBe(
      true,
    );
  });
  it("bản nháp chỉ hiện ở chế độ xem trước", () => {
    expect(isPageVisible({ ...base, status: "DRAFT" }, false)).toBe(false);
    expect(isPageVisible({ ...base, status: "DRAFT" }, true)).toBe(true);
  });
  it("FAQ nháp chỉ hiện khi xem trước", () => {
    expect(isFaqVisible("PUBLISHED", false)).toBe(true);
    expect(isFaqVisible("DRAFT", false)).toBe(false);
    expect(isFaqVisible("DRAFT", true)).toBe(true);
  });
});
