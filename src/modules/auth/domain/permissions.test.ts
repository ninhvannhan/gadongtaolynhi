import { describe, expect, it } from "vitest";
import { can, canManageUser } from "./permissions";

describe("permissions", () => {
  it("STAFF xử lý yêu cầu nhưng không sửa giá, không export", () => {
    expect(can("STAFF", "inquiry.process")).toBe(true);
    expect(can("STAFF", "product.edit_price")).toBe(false);
    expect(can("STAFF", "inquiry.export")).toBe(false);
  });

  it("EDITOR chỉ sửa nội dung, không xem yêu cầu", () => {
    expect(can("EDITOR", "content.edit")).toBe(true);
    expect(can("EDITOR", "inquiry.view")).toBe(false);
    expect(can("EDITOR", "product.edit_price")).toBe(false);
  });

  it("chỉ OWNER xuất bản nội dung cần chủ xác nhận", () => {
    expect(can("OWNER", "content.publish_owner_confirmed")).toBe(true);
    expect(can("ADMIN", "content.publish_owner_confirmed")).toBe(false);
  });

  it("ADMIN không quản lý được OWNER", () => {
    expect(canManageUser("ADMIN", "STAFF")).toBe(true);
    expect(canManageUser("ADMIN", "OWNER")).toBe(false);
    expect(canManageUser("OWNER", "OWNER")).toBe(true);
    expect(canManageUser("STAFF", "STAFF")).toBe(false);
  });
});
