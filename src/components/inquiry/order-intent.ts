/**
 * Kênh liên lạc giữa các nút "Đặt hàng" (card, section làm thịt hộ…) và form đặt hàng.
 * Nút chỉ CHỌN SẴN SẢN PHẨM; không bao giờ chọn sẵn hình thức nhận (FR-F02, Q-UX-01).
 */
import { isProductCode, type ProductCode } from "@/modules/product/domain/catalog";

export const ORDER_INTENT_EVENT = "inquiry:order-intent";

export interface OrderIntent {
  productCode: ProductCode;
  /** Làm nổi bật nhóm "Hình thức nhận" để khách tự chọn. */
  highlightService: boolean;
}

export function dispatchOrderIntent(intent: OrderIntent): void {
  window.dispatchEvent(new CustomEvent<OrderIntent>(ORDER_INTENT_EVENT, { detail: intent }));
}

export function parseOrderIntent(el: HTMLElement): OrderIntent | null {
  const code = el.dataset.order;
  if (!isProductCode(code)) return null;
  return { productCode: code, highlightService: el.dataset.highlightService === "true" };
}
