import "server-only";
import { CACHE_TAGS, cachedQuery } from "@/lib/cache";
import { db } from "@/lib/db";
import type { ProductCode, ProductKind } from "../domain/catalog";
import { isPubliclyVisible } from "../domain/visibility";

/** Loại đang bán của sản phẩm (D-047) – JSON-safe. */
export interface VariantView {
  id: string;
  name: string;
  specification: string | null;
  price: number;
}

/** Dữ liệu sản phẩm cho trang public – JSON-safe (giá dạng number VNĐ). */
export interface ProductView {
  id: string;
  code: ProductCode;
  slug: string;
  name: string;
  kind: ProductKind;
  shortDescription: string | null;
  description: string | null;
  /** Giá thấp nhất trong các loại đang bán ("Từ …"). Null = chưa có loại đang bán. */
  price: number | null;
  /** Các loại đang bán, theo thứ tự hiển thị. */
  variants: VariantView[];
  priceUnit: string | null;
  priceNote: string | null;
  specification: string | null;
  /** Chỉ có giá trị khi chủ kinh doanh đã xác nhận (BR-C04). */
  storageInfo: string | null;
  shippingInfo: string | null;
  minQuantity: number;
  maxQuantity: number;
  supportsButcherService: boolean;
  /** Đủ điều kiện hiển thị công khai (đã xuất bản + có giá). False chỉ gặp ở chế độ xem trước. */
  isPublic: boolean;
  updatedAt: string;
}

const loadAll = cachedQuery(
  async (): Promise<ProductView[]> => {
    const rows = await db.product.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        variants: { where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { price: "asc" }] },
      },
    });
    return rows.map((p) => ({
      id: p.id,
      code: p.code,
      slug: p.slug,
      name: p.name,
      kind: p.kind,
      shortDescription: p.shortDescription,
      description: p.description,
      price: p.price === null ? null : Number(p.price),
      variants: p.variants.map((v) => ({
        id: v.id,
        name: v.name,
        specification: v.specification,
        price: Number(v.price),
      })),
      priceUnit: p.priceUnit,
      priceNote: p.priceNote,
      specification: p.specification,
      storageInfo: p.storageInfoConfirmed ? p.storageInfo : null,
      shippingInfo: p.shippingInfo,
      minQuantity: p.minQuantity,
      maxQuantity: p.maxQuantity,
      supportsButcherService: p.supportsButcherService,
      isPublic: isPubliclyVisible(p),
      updatedAt: p.updatedAt.toISOString(),
    }));
  },
  "products:all",
  [CACHE_TAGS.products],
);

export async function listProducts(preview: boolean): Promise<ProductView[]> {
  const all = await loadAll();
  return all.filter((p) => preview || p.isPublic);
}

export async function getProductBySlug(slug: string, preview: boolean): Promise<ProductView | null> {
  return (await listProducts(preview)).find((p) => p.slug === slug) ?? null;
}
