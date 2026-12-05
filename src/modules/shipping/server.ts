/**
 * Vùng giao hàng: tỉnh/thành × nhóm vận chuyển → hỗ trợ / cần liên hệ / không hỗ trợ (FR-A08).
 * Chỉ là GỢI Ý cho nhân viên khi xác nhận khả năng giao – không tự chặn hay đổi yêu cầu của khách.
 */
import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import { type Actor, assertCan, optText, parseOrThrow } from "@/modules/admin/common";
import { writeAudit } from "@/modules/audit/audit";
import { SHIPPING_CATEGORIES } from "@/modules/product/domain/catalog";

export const SHIPPING_CATEGORY_LABELS: Record<(typeof SHIPPING_CATEGORIES)[number], string> = {
  LIVE_CHICKEN: "Gà sống",
  BUTCHERED_RAW: "Gà làm thịt hộ (hút chân không)",
  SALTED: "Hàng ủ muối",
  FRESH_FEET: "Chân gà tươi",
};
export const SHIPPING_SUPPORT_LABELS = {
  SUPPORTED: "Giao được",
  CONTACT: "Cần liên hệ",
  NOT_SUPPORTED: "Chưa giao",
} as const;

export const shippingRuleInputSchema = z.object({
  provinceCode: z.string().min(1).max(10),
  shippingCategory: z.enum(SHIPPING_CATEGORIES),
  /** "" = xóa quy tắc (chưa thiết lập). */
  support: z.enum(["SUPPORTED", "CONTACT", "NOT_SUPPORTED", ""]),
  note: optText(300),
});

export async function saveShippingRule(
  db: PrismaClient,
  actor: Actor,
  input: z.input<typeof shippingRuleInputSchema>,
) {
  assertCan(actor, "shipping.edit");
  const d = parseOrThrow(shippingRuleInputSchema, input);
  const key = { provinceCode: d.provinceCode, shippingCategory: d.shippingCategory };
  await db.$transaction(async (tx) => {
    const before = await tx.shippingRule.findUnique({ where: { provinceCode_shippingCategory: key } });
    if (d.support === "") {
      if (before) await tx.shippingRule.delete({ where: { id: before.id } });
    } else {
      await tx.shippingRule.upsert({
        where: { provinceCode_shippingCategory: key },
        create: { ...key, support: d.support, note: d.note, updatedBy: actor.id },
        update: { support: d.support, note: d.note, updatedBy: actor.id },
      });
    }
    await writeAudit(tx, {
      actorId: actor.id,
      action: "shipping.save",
      entityType: "shipping_rule",
      entityId: `${d.provinceCode}:${d.shippingCategory}`,
      before: before ? { support: before.support, note: before.note } : null,
      after: d.support ? { support: d.support, note: d.note } : null,
      ipHash: actor.ipHash,
    });
  });
}

export async function listShippingMatrix(db: PrismaClient, actor: Actor) {
  assertCan(actor, "inquiry.view");
  const [provinces, rules] = await Promise.all([
    db.province.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    db.shippingRule.findMany(),
  ]);
  return { provinces, rules };
}
