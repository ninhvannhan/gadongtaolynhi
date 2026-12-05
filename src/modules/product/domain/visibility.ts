/**
 * BR-P02: sản phẩm chỉ hiển thị công khai khi đã xuất bản VÀ có giá hợp lệ (> 0).
 * Chế độ xem trước (D-026, chỉ dev/staging) hiển thị cả sản phẩm chưa đủ điều kiện để review giao diện.
 */
export interface ProductVisibilityInput {
  isPublished: boolean;
  price: bigint | number | null;
}

export function isPubliclyVisible(p: ProductVisibilityInput): boolean {
  return p.isPublished && p.price !== null && Number(p.price) > 0;
}

export function isProductVisible(p: ProductVisibilityInput, preview: boolean): boolean {
  return preview || isPubliclyVisible(p);
}
