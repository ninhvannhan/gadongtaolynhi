/**
 * Loại & giá của sản phẩm (D-047). Quyền: product.edit_price (OWNER/ADMIN).
 * - products.price luôn = giá thấp nhất trong các loại đang bán (tự cập nhật, không sửa tay).
 * - Sản phẩm đang hiển thị công khai phải còn ≥ 1 loại đang bán (BR-P02).
 * - Không xóa loại đã có yêu cầu đặt hàng → ẩn (bỏ "Đang bán").
 */
import { z } from "zod";
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { AppError } from "@/lib/errors";
import {
  type Actor,
  assertCan,
  diff,
  optText,
  parseOrThrow,
  priceInput,
  reqText,
} from "@/modules/admin/common";
import { writeAudit } from "@/modules/audit/audit";

type Tx = Prisma.TransactionClient;

const variantFields = {
  name: reqText(1, 80, "tên loại"),
  specification: optText(200),
  price: priceInput.refine((v) => v !== null, "Vui lòng nhập giá."),
  sortOrder: z.coerce.number().int().min(0, "Từ 0 đến 999.").max(999, "Từ 0 đến 999."),
  isActive: z.boolean(),
};

export const createVariantInputSchema = z.object({ productId: z.uuid(), ...variantFields });
export const updateVariantInputSchema = z.object({ id: z.uuid(), ...variantFields });

export type CreateVariantInput = z.input<typeof createVariantInputSchema>;
export type UpdateVariantInput = z.input<typeof updateVariantInputSchema>;

export const NEED_ACTIVE_VARIANT =
  "Sản phẩm đang hiển thị công khai cần ít nhất một loại đang bán. Bỏ “Hiển thị công khai” của sản phẩm trước.";

/** Cập nhật products.price = giá thấp nhất trong các loại đang bán; chặn nếu sản phẩm đang hiển thị mà hết loại. */
export async function syncProductPrice(tx: Tx, productId: string): Promise<bigint | null> {
  const agg = await tx.productVariant.aggregate({
    where: { productId, isActive: true },
    _min: { price: true },
  });
  const price = agg._min.price ?? null;
  const product = await tx.product.findUniqueOrThrow({ where: { id: productId } });
  if (price === null && product.isPublished) throw new AppError("CONFLICT", NEED_ACTIVE_VARIANT);
  if (product.price !== price) await tx.product.update({ where: { id: productId }, data: { price } });
  return price;
}

function duplicateName(e: unknown): never {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
    throw new AppError("CONFLICT", "Tên loại bị trùng.", {
      fields: { name: "Sản phẩm đã có loại cùng tên." },
    });
  }
  throw e;
}

export async function createVariant(db: PrismaClient, actor: Actor, input: CreateVariantInput) {
  assertCan(actor, "product.edit_price", "Bạn không có quyền sửa giá sản phẩm.");
  const { productId, ...data } = parseOrThrow(createVariantInputSchema, input);
  const product = await db.product.findUnique({ where: { id: productId } });
  if (!product) throw new AppError("NOT_FOUND", "Không tìm thấy sản phẩm.");

  return db
    .$transaction(async (tx) => {
      const v = await tx.productVariant.create({ data: { ...data, price: data.price!, productId } });
      await syncProductPrice(tx, productId);
      await writeAudit(tx, {
        actorId: actor.id,
        action: "product_variant.create",
        entityType: "product_variant",
        entityId: v.id,
        after: { productId, ...data, price: data.price!.toString() },
        ipHash: actor.ipHash,
      });
      return { id: v.id };
    })
    .catch(duplicateName);
}

export async function updateVariant(db: PrismaClient, actor: Actor, input: UpdateVariantInput) {
  assertCan(actor, "product.edit_price", "Bạn không có quyền sửa giá sản phẩm.");
  const { id, ...fields } = parseOrThrow(updateVariantInputSchema, input);
  const v = await db.productVariant.findUnique({ where: { id } });
  if (!v) throw new AppError("NOT_FOUND", "Không tìm thấy loại.");

  const d = diff(v, { ...fields, price: fields.price! });
  if (d.changed.length === 0) return { id, changed: [] as string[] };

  await db
    .$transaction(async (tx) => {
      await tx.productVariant.update({ where: { id }, data: { ...fields, price: fields.price! } });
      await syncProductPrice(tx, v.productId);
      await writeAudit(tx, {
        actorId: actor.id,
        action: "product_variant.update",
        entityType: "product_variant",
        entityId: id,
        before: d.before,
        after: d.after,
        ipHash: actor.ipHash,
      });
    })
    .catch(duplicateName);
  return { id, changed: d.changed };
}

export async function deleteVariant(db: PrismaClient, actor: Actor, input: { id: string }) {
  assertCan(actor, "product.edit_price", "Bạn không có quyền sửa giá sản phẩm.");
  const { id } = parseOrThrow(z.object({ id: z.uuid() }), input);
  const v = await db.productVariant.findUnique({
    where: { id },
    include: { _count: { select: { inquiryItems: true } } },
  });
  if (!v) throw new AppError("NOT_FOUND", "Không tìm thấy loại.");
  if (v._count.inquiryItems > 0) {
    throw new AppError(
      "CONFLICT",
      "Loại này đã có yêu cầu đặt hàng nên không xóa được. Bỏ chọn “Đang bán” để ẩn khỏi trang web.",
    );
  }
  await db.$transaction(async (tx) => {
    await tx.productVariant.delete({ where: { id } });
    await syncProductPrice(tx, v.productId);
    await writeAudit(tx, {
      actorId: actor.id,
      action: "product_variant.delete",
      entityType: "product_variant",
      entityId: id,
      before: { productId: v.productId, name: v.name, price: v.price.toString() },
      ipHash: actor.ipHash,
    });
  });
  return { id };
}
