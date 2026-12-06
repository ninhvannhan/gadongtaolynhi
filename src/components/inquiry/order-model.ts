/**
 * Mô hình chọn hàng dùng chung cho bảng giá, form đặt hàng và thanh tóm tắt (D-047, mockup
 * design/bang-gia-dat-hang.html). Thuần dữ liệu – không có thông tin cá nhân.
 */
import { SERVICE_TYPES, type ServiceType } from "@/modules/inquiry/domain/service-rules";
import type { ProductCode } from "@/modules/product/domain/catalog";

export interface FormProduct {
  code: ProductCode;
  slug: string;
  name: string;
  price: number | null;
  priceUnit: string | null;
  minQuantity: number;
  maxQuantity: number;
  supportsButcherService: boolean;
  /** Loại đang bán (D-047). Rỗng = sản phẩm chưa có loại (chỉ gặp ở chế độ xem trước). */
  variants: { id: string; name: string; specification: string | null; price: number }[];
}

/** Một lựa chọn để đặt: một loại, hoặc cả sản phẩm khi chưa có loại. */
export interface Choice {
  variantId: string | null;
  name: string | null;
  specification: string | null;
  price: number | null;
}

export function choicesOf(p: FormProduct): Choice[] {
  return p.variants.length > 0
    ? p.variants.map((v) => ({
        variantId: v.id,
        name: v.name,
        specification: v.specification,
        price: v.price,
      }))
    : [{ variantId: null, name: null, specification: null, price: p.price }];
}

export const servicesOf = (p: FormProduct) => (p.supportsButcherService ? SERVICE_TYPES : ([null] as const));

/** Khóa số lượng: "MÃ|loại|hình thức" (dấu "-" = không có). */
export const lineKey = (code: string, variantId: string | null, serviceType: string | null) =>
  `${code}|${variantId ?? "-"}|${serviceType ?? "-"}`;

export interface Line {
  key: string;
  product: FormProduct;
  choice: Choice;
  quantity: number;
  serviceType: ServiceType | null;
}

/** Các dòng đã chọn theo thứ tự sản phẩm → loại → Nhận sống, Làm thịt hộ. Khóa lạ (loại đã ẩn) bị bỏ qua. */
export function buildLines(products: FormProduct[], qty: Record<string, number>): Line[] {
  const out: Line[] = [];
  for (const p of products) {
    for (const choice of choicesOf(p)) {
      for (const t of servicesOf(p)) {
        const key = lineKey(p.code, choice.variantId, t);
        const q = qty[key] ?? 0;
        if (q > 0) out.push({ key, product: p, choice, quantity: q, serviceType: t });
      }
    }
  }
  return out;
}

/** Tổng số lượng mọi dòng của một sản phẩm (mọi loại, mọi hình thức nhận). */
export function productTotal(p: FormProduct, qty: Record<string, number>): number {
  const prefix = `${p.code}|`;
  return Object.entries(qty).reduce((s, [k, v]) => (k.startsWith(prefix) ? s + v : s), 0);
}

/** Số lượng mới của một dòng, giữ TỔNG sản phẩm trong [min, max] (chia nhiều dòng vẫn tính chung). */
export function clampQty(p: FormProduct, qty: Record<string, number>, key: string, raw: number): number {
  const current = qty[key] ?? 0;
  const others = productTotal(p, qty) - current;
  let next = Math.max(0, Math.min(Math.trunc(raw) || 0, p.maxQuantity - others));
  // Từ 0 bấm + → nhảy tới mức tối thiểu; giảm xuống dưới mức tối thiểu → bỏ dòng.
  if (next > 0 && others + next < p.minQuantity) next = next > current ? p.minQuantity - others : 0;
  return next;
}

export function linesTotal(lines: Line[]): { subtotal: number; missingPrice: boolean; quantity: number } {
  return {
    subtotal: lines.reduce((s, l) => s + (l.choice.price ?? 0) * l.quantity, 0),
    missingPrice: lines.some((l) => l.choice.price === null),
    quantity: lines.reduce((s, l) => s + l.quantity, 0),
  };
}

/** id phần tử của một sản phẩm trong bảng chọn (để nút "Đặt hàng" nơi khác cuộn tới). */
export const pickerAnchor = (code: string) => `chon-${code.toLowerCase().replace(/_/g, "-")}`;

/** Rút gọn dữ liệu sản phẩm (server) thành dữ liệu cần cho bảng chọn (client). */
export function toFormProduct(p: {
  code: ProductCode;
  slug: string;
  name: string;
  price: number | null;
  priceUnit: string | null;
  minQuantity: number;
  maxQuantity: number;
  supportsButcherService: boolean;
  variants: FormProduct["variants"];
}): FormProduct {
  return {
    code: p.code,
    slug: p.slug,
    name: p.name,
    price: p.price,
    priceUnit: p.priceUnit,
    minQuantity: p.minQuantity,
    maxQuantity: p.maxQuantity,
    supportsButcherService: p.supportsButcherService,
    variants: p.variants,
  };
}
