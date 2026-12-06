"use server";

import { refresh, updateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache";
import { db } from "@/lib/db";
import { type ActionResult, adminAction, fd } from "@/modules/admin/guard";
import { updateProduct } from "@/modules/product/server/admin";
import { createVariant, deleteVariant, updateVariant } from "@/modules/product/server/variants";

type R = ActionResult | null;

export async function updateProductAction(_p: R, form: FormData): Promise<ActionResult> {
  // Quyền chi tiết (giá/nội dung/xác nhận bảo quản) kiểm tra trong service theo trường thay đổi.
  return adminAction(null, async (actor) => {
    const r = await updateProduct(db, actor, {
      id: fd.str(form, "id"),
      name: fd.str(form, "name"),
      shortDescription: fd.opt(form, "shortDescription"),
      description: fd.opt(form, "description"),
      specification: fd.opt(form, "specification"),
      storageInfo: fd.opt(form, "storageInfo"),
      storageInfoConfirmed: fd.bool(form, "storageInfoConfirmed"),
      shippingInfo: fd.opt(form, "shippingInfo"),
      minQuantity: fd.str(form, "minQuantity"),
      maxQuantity: fd.str(form, "maxQuantity"),
      sortOrder: fd.str(form, "sortOrder"),
      priceUnit: fd.opt(form, "priceUnit"),
      priceNote: fd.opt(form, "priceNote"),
      isPublished: fd.bool(form, "isPublished"),
    });
    if (r.changed.length === 0) return { ok: true, message: "Không có thay đổi." };
    updateTag(CACHE_TAGS.products);
    refresh();
    return { ok: true, message: "Đã lưu sản phẩm." };
  });
}

// ---------------------------------------------------------------- Loại & giá (D-047)
const variantForm = (form: FormData) => ({
  name: fd.str(form, "name"),
  specification: fd.opt(form, "specification"),
  price: fd.str(form, "price"),
  sortOrder: fd.str(form, "sortOrder") || "0",
  isActive: fd.bool(form, "isActive"),
});

function afterVariantChange() {
  updateTag(CACHE_TAGS.products);
  refresh();
}

export async function createVariantAction(_p: R, form: FormData): Promise<ActionResult> {
  return adminAction("product.edit_price", async (actor) => {
    await createVariant(db, actor, { productId: fd.str(form, "productId"), ...variantForm(form) });
    afterVariantChange();
    return { ok: true, message: "Đã thêm loại." };
  });
}

export async function updateVariantAction(_p: R, form: FormData): Promise<ActionResult> {
  return adminAction("product.edit_price", async (actor) => {
    const r = await updateVariant(db, actor, { id: fd.str(form, "id"), ...variantForm(form) });
    if (r.changed.length === 0) return { ok: true, message: "Không có thay đổi." };
    afterVariantChange();
    return { ok: true, message: "Đã lưu loại." };
  });
}

export async function deleteVariantAction(_p: R, form: FormData): Promise<ActionResult> {
  return adminAction("product.edit_price", async (actor) => {
    await deleteVariant(db, actor, { id: fd.str(form, "id") });
    afterVariantChange();
    return { ok: true, message: "Đã xóa loại." };
  });
}
