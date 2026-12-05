/**
 * Đẩy sự kiện chuyển đổi vào window.dataLayer (GTM) – docs/conversion-tracking.md.
 * KHÔNG gửi dữ liệu cá nhân: tham số chỉ gồm mã sản phẩm, vị trí CTA, số lượng…
 * sanitizeParams() loại bỏ mọi giá trị giống số điện thoại/email phòng khi gọi nhầm.
 */
export type TrackEvent =
  | "click_phone"
  | "click_zalo"
  | "click_order"
  | "form_start"
  | "form_submit"
  | "form_error"
  | "lead_success"
  | "view_item";

export type TrackParams = Record<string, string | number | null | undefined>;

const PHONE_LIKE = /(\+?\d[\s.-]?){8,}/;
const EMAIL_LIKE = /@/;

export function sanitizeParams(params: TrackParams): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v === null || v === undefined || v === "") continue;
    if (typeof v === "string" && (PHONE_LIKE.test(v) || EMAIL_LIKE.test(v))) continue;
    out[k] = v;
  }
  return out;
}

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

export function track(event: TrackEvent, params: TrackParams = {}): void {
  if (typeof window === "undefined") return;
  const clean = sanitizeParams(params);
  window.dataLayer ??= [];
  window.dataLayer.push({ event, ...clean });
  if (process.env.NODE_ENV !== "production") console.debug("[track]", event, clean);
}
