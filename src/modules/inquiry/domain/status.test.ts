import { describe, expect, it } from "vitest";
import { allowedNextStatuses, checkTransition, INQUIRY_STATUSES, type TransitionContext } from "./status";

const base: TransitionContext = {
  hasButcherItem: false,
  allButcherItemsSealed: false,
  deliveryChecked: true,
};
const butcher: TransitionContext = {
  hasButcherItem: true,
  allButcherItemsSealed: false,
  deliveryChecked: true,
};

describe("checkTransition – luồng hợp lệ", () => {
  it("đi hết luồng không làm thịt hộ", () => {
    const path = ["NEW", "CONTACTING", "CONFIRMED", "PREPARING", "PACKING", "SHIPPING", "COMPLETED"] as const;
    for (let i = 0; i < path.length - 1; i++) {
      expect(checkTransition(path[i]!, path[i + 1]!, base)).toEqual({ ok: true });
    }
  });

  it("đi hết luồng có làm thịt hộ, qua PROCESSING", () => {
    expect(checkTransition("PREPARING", "PROCESSING", butcher)).toEqual({ ok: true });
    expect(checkTransition("PROCESSING", "PACKING", { ...butcher, allButcherItemsSealed: true })).toEqual({
      ok: true,
    });
  });
});

describe("checkTransition – bị chặn", () => {
  it("không nhảy cóc trạng thái", () => {
    expect(checkTransition("NEW", "CONFIRMED", base)).toEqual({ ok: false, error: "INVALID_TRANSITION" });
    expect(checkTransition("CONTACTING", "SHIPPING", base)).toEqual({
      ok: false,
      error: "INVALID_TRANSITION",
    });
  });

  it("không lùi trạng thái", () => {
    expect(checkTransition("SHIPPING", "PACKING", base)).toEqual({ ok: false, error: "INVALID_TRANSITION" });
  });

  it("CONFIRMED cần đã xác nhận khả năng giao", () => {
    expect(checkTransition("CONTACTING", "CONFIRMED", { ...base, deliveryChecked: false })).toEqual({
      ok: false,
      error: "DELIVERY_NOT_CHECKED",
    });
  });

  it("PROCESSING chỉ khi có dòng làm thịt hộ", () => {
    expect(checkTransition("PREPARING", "PROCESSING", base)).toEqual({
      ok: false,
      error: "PROCESSING_REQUIRES_BUTCHER",
    });
  });

  it("đơn làm thịt hộ không được bỏ qua PROCESSING", () => {
    expect(checkTransition("PREPARING", "PACKING", butcher)).toEqual({
      ok: false,
      error: "BUTCHER_REQUIRES_PROCESSING",
    });
  });

  it("chưa hút chân không xong thì chưa được đóng gói", () => {
    expect(checkTransition("PROCESSING", "PACKING", butcher)).toEqual({
      ok: false,
      error: "PROCESSING_NOT_FINISHED",
    });
  });

  it("trạng thái kết thúc không chuyển tiếp được", () => {
    expect(checkTransition("COMPLETED", "CANCELLED", { ...base, cancelReason: "x" })).toEqual({
      ok: false,
      error: "TERMINAL_STATUS",
    });
    expect(checkTransition("CANCELLED", "NEW", base)).toEqual({ ok: false, error: "TERMINAL_STATUS" });
  });

  it("hủy bắt buộc có lý do", () => {
    expect(checkTransition("NEW", "CANCELLED", base)).toEqual({ ok: false, error: "CANCEL_REASON_REQUIRED" });
    expect(checkTransition("NEW", "CANCELLED", { ...base, cancelReason: "   " })).toEqual({
      ok: false,
      error: "CANCEL_REASON_REQUIRED",
    });
    expect(checkTransition("SHIPPING", "CANCELLED", { ...base, cancelReason: "Khách đổi ý" })).toEqual({
      ok: true,
    });
  });
});

describe("allowedNextStatuses", () => {
  it("trả về nút hợp lệ cho Admin", () => {
    expect(allowedNextStatuses("PREPARING", butcher)).toEqual(["PROCESSING", "CANCELLED"]);
    expect(allowedNextStatuses("PREPARING", base)).toEqual(["PACKING", "CANCELLED"]);
    expect(allowedNextStatuses("COMPLETED", base)).toEqual([]);
  });

  it("mọi trạng thái chưa kết thúc đều hủy được", () => {
    for (const s of INQUIRY_STATUSES.filter((x) => x !== "COMPLETED" && x !== "CANCELLED")) {
      expect(allowedNextStatuses(s, base)).toContain("CANCELLED");
    }
  });
});
