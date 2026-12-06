/**
 * Nội dung thông báo Admin (FR-A10). CHỈ gồm mã yêu cầu, sản phẩm, hình thức nhận, nguồn và link Admin –
 * KHÔNG có tên, SĐT, địa chỉ khách (thông báo đi qua dịch vụ bên ngoài: email, Telegram).
 * Ngoại lệ do chủ quyết định (D-052): kênh GOOGLE_SHEET ghi đủ thông tin khách vào Trang tính của chủ –
 * dữ liệu khách KHÔNG nằm trong outbox, sender đọc từ DB lúc gửi.
 */
export const NOTIFICATION_CHANNELS = ["EMAIL", "TELEGRAM", "GOOGLE_SHEET"] as const;
export type NotificationChannelName = (typeof NOTIFICATION_CHANNELS)[number];

export interface NewInquiryPayload {
  type: "NEW_INQUIRY";
  inquiryCode: string;
  items: { productName: string; quantity: number; serviceLabel: string | null }[];
  source: string;
  adminUrl: string;
  /** Tạo ở chế độ xem trước (dev/staging). */
  preview: boolean;
}

export const MAX_NOTIFICATION_ATTEMPTS = 5;

/** Thử lại sau 1, 2, 4, 8 phút. */
export function retryDelayMs(attempts: number): number {
  return 60_000 * 2 ** Math.max(0, attempts - 1);
}

export function formatNewInquiry(p: NewInquiryPayload): { subject: string; text: string } {
  const prefix = p.preview ? "[XEM TRƯỚC] " : "";
  const lines = p.items.map(
    (it) => `• ${it.productName} × ${it.quantity}${it.serviceLabel ? ` – ${it.serviceLabel}` : ""}`,
  );
  return {
    subject: `${prefix}Yêu cầu đặt hàng mới ${p.inquiryCode}`,
    text: [
      `${prefix}Có yêu cầu đặt hàng mới: ${p.inquiryCode}`,
      ...lines,
      `Nguồn: ${p.source}`,
      `Xem chi tiết (cần đăng nhập): ${p.adminUrl}`,
    ].join("\n"),
  };
}

export function isNewInquiryPayload(v: unknown): v is NewInquiryPayload {
  return !!v && typeof v === "object" && (v as { type?: unknown }).type === "NEW_INQUIRY";
}
