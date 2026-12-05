/**
 * State machine trạng thái yêu cầu (docs/user-flows.md §3).
 */
export const INQUIRY_STATUSES = [
  "NEW",
  "CONTACTING",
  "CONFIRMED",
  "PREPARING",
  "PROCESSING",
  "PACKING",
  "SHIPPING",
  "COMPLETED",
  "CANCELLED",
] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

export const TERMINAL_STATUSES: readonly InquiryStatus[] = ["COMPLETED", "CANCELLED"];

const FORWARD: Record<InquiryStatus, readonly InquiryStatus[]> = {
  NEW: ["CONTACTING"],
  CONTACTING: ["CONFIRMED"],
  CONFIRMED: ["PREPARING"],
  PREPARING: ["PROCESSING", "PACKING"],
  PROCESSING: ["PACKING"],
  PACKING: ["SHIPPING"],
  SHIPPING: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

export interface TransitionContext {
  /** Yêu cầu có ít nhất một dòng làm thịt hộ. */
  hasButcherItem: boolean;
  /** Mọi dòng làm thịt hộ đã ở bước VACUUM_SEALED. */
  allButcherItemsSealed: boolean;
  /** Nhân viên đã xác nhận khả năng giao. */
  deliveryChecked: boolean;
  /** Lý do hủy (bắt buộc khi chuyển CANCELLED). */
  cancelReason?: string | null;
}

export type TransitionError =
  | "TERMINAL_STATUS"
  | "INVALID_TRANSITION"
  | "DELIVERY_NOT_CHECKED"
  | "PROCESSING_REQUIRES_BUTCHER"
  | "BUTCHER_REQUIRES_PROCESSING"
  | "PROCESSING_NOT_FINISHED"
  | "CANCEL_REASON_REQUIRED";

export type TransitionResult = { ok: true } | { ok: false; error: TransitionError };

export function isTerminal(status: InquiryStatus): boolean {
  return TERMINAL_STATUSES.includes(status);
}

export function checkTransition(
  from: InquiryStatus,
  to: InquiryStatus,
  ctx: TransitionContext,
): TransitionResult {
  if (isTerminal(from)) return { ok: false, error: "TERMINAL_STATUS" };

  if (to === "CANCELLED") {
    if (!ctx.cancelReason || ctx.cancelReason.trim().length === 0) {
      return { ok: false, error: "CANCEL_REASON_REQUIRED" };
    }
    return { ok: true };
  }

  if (!FORWARD[from].includes(to)) return { ok: false, error: "INVALID_TRANSITION" };

  if (to === "CONFIRMED" && !ctx.deliveryChecked) return { ok: false, error: "DELIVERY_NOT_CHECKED" };
  if (to === "PROCESSING" && !ctx.hasButcherItem) return { ok: false, error: "PROCESSING_REQUIRES_BUTCHER" };
  if (from === "PREPARING" && to === "PACKING" && ctx.hasButcherItem) {
    return { ok: false, error: "BUTCHER_REQUIRES_PROCESSING" };
  }
  if (from === "PROCESSING" && to === "PACKING" && !ctx.allButcherItemsSealed) {
    return { ok: false, error: "PROCESSING_NOT_FINISHED" };
  }
  return { ok: true };
}

/** Các trạng thái kế tiếp hợp lệ – dùng để hiển thị nút trong Admin. */
export function allowedNextStatuses(from: InquiryStatus, ctx: TransitionContext): InquiryStatus[] {
  if (isTerminal(from)) return [];
  const forward = FORWARD[from].filter((to) => checkTransition(from, to, { ...ctx, cancelReason: "x" }).ok);
  return [...forward, "CANCELLED"];
}

export const INQUIRY_STATUS_LABELS: Record<InquiryStatus, string> = {
  NEW: "Mới nhận",
  CONTACTING: "Đang liên hệ",
  CONFIRMED: "Khách đã xác nhận",
  PREPARING: "Đang chuẩn bị",
  PROCESSING: "Đang làm thịt",
  PACKING: "Đang đóng gói",
  SHIPPING: "Đang giao",
  COMPLETED: "Giao thành công",
  CANCELLED: "Đã hủy",
};
