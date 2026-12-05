/**
 * Danh mục sản phẩm cố định – đúng 4 sản phẩm đã chốt (docs/business-requirements.md §4).
 * Tên/giá/mô tả hiển thị do Admin quản lý trong DB; file này chỉ định nghĩa
 * định danh, slug và thuộc tính nghiệp vụ không đổi. Dùng cho seed và kiểm tra.
 */

export const PRODUCT_CODES = ["GA_U_MUOI", "GA_BIEU_SONG", "CHAN_GA_U_MUOI", "CHAN_GA_TUOI"] as const;
export type ProductCode = (typeof PRODUCT_CODES)[number];

export const PRODUCT_KINDS = ["PROCESSED", "LIVE", "FRESH"] as const;
export type ProductKind = (typeof PRODUCT_KINDS)[number];

export const SHIPPING_CATEGORIES = ["LIVE_CHICKEN", "BUTCHERED_RAW", "SALTED", "FRESH_FEET"] as const;
export type ShippingCategory = (typeof SHIPPING_CATEGORIES)[number];

export interface ProductDefinition {
  code: ProductCode;
  slug: string;
  /** Tên mặc định khi seed – Admin sửa được. */
  defaultName: string;
  kind: ProductKind;
  shippingCategory: ShippingCategory;
  supportsButcherService: boolean;
  sortOrder: number;
}

export const PRODUCT_CATALOG: readonly ProductDefinition[] = [
  {
    code: "GA_U_MUOI",
    slug: "ga-dong-tao-u-muoi",
    defaultName: "Gà Đông Tảo ủ muối",
    kind: "PROCESSED",
    shippingCategory: "SALTED",
    supportsButcherService: false,
    sortOrder: 1,
  },
  {
    code: "GA_BIEU_SONG",
    slug: "ga-dong-tao-bieu-song",
    defaultName: "Gà Đông Tảo biếu (sống)",
    kind: "LIVE",
    shippingCategory: "LIVE_CHICKEN",
    supportsButcherService: true,
    sortOrder: 2,
  },
  {
    code: "CHAN_GA_U_MUOI",
    slug: "chan-ga-dong-tao-u-muoi",
    defaultName: "Chân gà Đông Tảo ủ muối",
    kind: "PROCESSED",
    shippingCategory: "SALTED",
    supportsButcherService: false,
    sortOrder: 3,
  },
  {
    code: "CHAN_GA_TUOI",
    slug: "chan-ga-dong-tao-tuoi",
    defaultName: "Chân gà Đông Tảo tươi",
    kind: "FRESH",
    shippingCategory: "FRESH_FEET",
    supportsButcherService: false,
    sortOrder: 4,
  },
] as const;

export function isProductCode(value: unknown): value is ProductCode {
  return typeof value === "string" && (PRODUCT_CODES as readonly string[]).includes(value);
}

export function getProductDefinition(code: ProductCode): ProductDefinition {
  const def = PRODUCT_CATALOG.find((p) => p.code === code);
  if (!def) throw new Error(`Không có định nghĩa cho sản phẩm ${code}`);
  return def;
}

/** Nhóm vận chuyển thực tế của một dòng hàng: gà sống làm thịt hộ chuyển sang nhóm "đã sơ chế". */
export function effectiveShippingCategory(
  code: ProductCode,
  serviceType: "LIVE" | "BUTCHER" | null,
): ShippingCategory {
  if (code === "GA_BIEU_SONG" && serviceType === "BUTCHER") return "BUTCHERED_RAW";
  return getProductDefinition(code).shippingCategory;
}
