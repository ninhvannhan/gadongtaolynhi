/**
 * Quy tắc xuất bản nội dung (FR-P05, FR-CM10, BR-C04).
 */
export interface PageLike {
  status: "DRAFT" | "PUBLISHED";
  body: string;
  requiresOwnerConfirmation: boolean;
  ownerConfirmedAt: Date | string | null;
}

/** Trang chỉ hiển thị khi đã xuất bản, có nội dung và (nếu cần) đã được chủ xác nhận. */
export function isPagePublic(p: PageLike): boolean {
  if (p.status !== "PUBLISHED" || !p.body.trim()) return false;
  return !p.requiresOwnerConfirmation || p.ownerConfirmedAt !== null;
}

/** Xem trước: hiện cả bản nháp có nội dung (không bao giờ hiện trang rỗng). */
export function isPageVisible(p: PageLike, preview: boolean): boolean {
  if (isPagePublic(p)) return true;
  return preview && p.body.trim().length > 0;
}

export function isFaqVisible(status: "DRAFT" | "PUBLISHED", preview: boolean): boolean {
  return status === "PUBLISHED" || (preview && status === "DRAFT");
}
