/**
 * Sửa sản phẩm (api-specification.md §5). Không tạo/xóa sản phẩm (D-012: cố định 4 sản phẩm).
 * Quyền theo từng nhóm trường: giá & xuất bản → product.edit_price (OWNER/ADMIN);
 * mô tả → content.edit (+ EDITOR); xác nhận thông tin bảo quản → chỉ OWNER (BR-C04).
 */
import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import { AppError } from "@/lib/errors";
import { type Actor, assertCan, diff, optText, parseOrThrow, reqText } from "@/modules/admin/common";
import { writeAudit } from "@/modules/audit/audit";
import { can } from "@/modules/auth/domain/permissions";

export const updateProductInputSchema = z
  .object({
    id: z.uuid(),
    name: reqText(2, 120, "tên sản phẩm"),
    shortDescription: optText(300),
    description: optText(5000),
    specification: optText(2000),
    storageInfo: optText(1000),
    storageInfoConfirmed: z.boolean(),
    shippingInfo: optText(1000),
    minQuantity: z.coerce.number().int().min(1, "Tối thiểu 1.").max(999),
    maxQuantity: z.coerce.number().int().min(1).max(999, "Tối đa 999."),
    sortOrder: z.coerce.number().int().min(0).max(999),
    priceUnit: optText(30),
    priceNote: optText(300),
    isPublished: z.boolean(),
  })
  .refine((v) => v.maxQuantity >= v.minQuantity, {
    path: ["maxQuantity"],
    message: "Số lượng tối đa phải ≥ tối thiểu.",
  });

export type UpdateProductInput = z.input<typeof updateProductInputSchema>;

/** Giá nằm ở từng loại (variants.ts); products.price do hệ thống tự cập nhật, không nhận từ form. */
const PRICE_FIELDS = ["priceUnit", "priceNote", "isPublished"] as const;

export async function updateProduct(db: PrismaClient, actor: Actor, input: UpdateProductInput) {
  if (!can(actor.role, "content.edit") && !can(actor.role, "product.edit_price"))
    assertCan(actor, "content.edit");
  const { id, ...fields } = parseOrThrow(updateProductInputSchema, input);
  const product = await db.product.findUnique({ where: { id } });
  if (!product) throw new AppError("NOT_FOUND", "Không tìm thấy sản phẩm.");

  // Sửa nội dung bảo quản đã xác nhận mà không phải OWNER → bỏ xác nhận (cần chủ duyệt lại).
  const isOwner = can(actor.role, "content.publish_owner_confirmed");
  if (!isOwner && fields.storageInfo !== product.storageInfo) fields.storageInfoConfirmed = false;
  if (!fields.storageInfo) fields.storageInfoConfirmed = false;

  if (fields.isPublished && product.price === null) {
    throw new AppError("VALIDATION_ERROR", "Dữ liệu chưa hợp lệ.", {
      fields: { isPublished: "Cần thêm ít nhất một loại đang bán (có giá) trước khi hiển thị (BR-P02)." },
    });
  }

  const d = diff(product, fields);
  if (d.changed.length === 0) return { id: product.id, changed: [] as string[] };

  const priceChanged = d.changed.some((k) => (PRICE_FIELDS as readonly string[]).includes(k));
  const contentChanged = d.changed.some((k) => !(PRICE_FIELDS as readonly string[]).includes(k));
  if (priceChanged)
    assertCan(actor, "product.edit_price", "Bạn không có quyền sửa giá hoặc xuất bản sản phẩm.");
  if (contentChanged) assertCan(actor, "content.edit");
  if (d.after.storageInfoConfirmed === true && !isOwner) {
    throw new AppError("FORBIDDEN", "Chỉ chủ kinh doanh (OWNER) xác nhận thông tin bảo quản.");
  }

  await db.$transaction(async (tx) => {
    await tx.product.update({ where: { id: product.id }, data: fields });
    await writeAudit(tx, {
      actorId: actor.id,
      action: "product.update",
      entityType: "product",
      entityId: product.id,
      before: d.before,
      after: d.after,
      ipHash: actor.ipHash,
    });
  });
  return { id: product.id, changed: d.changed };
}
