"use client";

/**
 * Trạng thái chọn hàng dùng chung giữa bảng giá (khối Sản phẩm / trang sản phẩm), form đặt hàng và
 * thanh tóm tắt dưới màn hình. Số lượng lưu trong sessionStorage của trình duyệt để giữ khi chuyển
 * trang – chỉ mã sản phẩm/loại + số lượng, KHÔNG có thông tin cá nhân.
 */
import { useSyncExternalStore } from "react";
import type { ProductCode } from "@/modules/product/domain/catalog";

const STORAGE_KEY = "gdt-order-qty-v1";

export interface OrderSummary {
  lineCount: number;
  quantity: number;
  /** null = có dòng chưa niêm yết giá. */
  subtotal: number | null;
}

interface OrderState {
  qty: Record<string, number>;
  highlight: ProductCode | null;
  /** Lỗi theo dòng (khóa lineKey) do form đặt hàng báo về – hiện cạnh ô số lượng trong bảng chọn. */
  lineErrors: Record<string, string>;
  /** Tóm tắt do bảng chọn/form tính (cần dữ liệu giá) – null khi trang không có bảng chọn. */
  summary: OrderSummary | null;
}

const EMPTY: OrderState = { qty: {}, highlight: null, lineErrors: {}, summary: null };
let state: OrderState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object") {
      const qty: Record<string, number> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === "number" && Number.isInteger(v) && v > 0 && v <= 999) qty[k] = v;
      }
      state = { ...state, qty };
    }
  } catch {
    // Trình duyệt chặn lưu trữ → vẫn dùng được trong trang hiện tại.
  }
}

function set(patch: Partial<OrderState>) {
  state = { ...state, ...patch };
  if (patch.qty) {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state.qty));
    } catch {
      /* bỏ qua */
    }
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  load();
  listeners.add(l);
  // Đã nạp từ sessionStorage sau lần vẽ đầu → báo cho component vẽ lại.
  queueMicrotask(l);
  return () => listeners.delete(l);
}

export const orderStore = {
  setQty(key: string, value: number) {
    const qty = { ...state.qty };
    if (value > 0) qty[key] = value;
    else delete qty[key];
    const lineErrors = { ...state.lineErrors };
    delete lineErrors[key];
    set({ qty, lineErrors });
  },
  setHighlight(highlight: ProductCode | null) {
    set({ highlight });
  },
  setLineErrors(lineErrors: Record<string, string>) {
    if (JSON.stringify(lineErrors) !== JSON.stringify(state.lineErrors)) set({ lineErrors });
  },
  setSummary(summary: OrderSummary | null) {
    if (JSON.stringify(summary) !== JSON.stringify(state.summary)) set({ summary });
  },
  /** Sau khi gửi thành công. */
  clear() {
    set({ qty: {}, highlight: null, lineErrors: {} });
  },
};

export function useOrderState(): OrderState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => EMPTY,
  );
}
