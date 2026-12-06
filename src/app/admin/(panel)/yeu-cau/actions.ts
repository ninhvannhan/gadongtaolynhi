"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { SERVICE_TYPES, type ServiceType } from "@/modules/inquiry/domain/service-rules";
import { PRODUCT_CODES, type ProductCode } from "@/modules/product/domain/catalog";
import { type ActionResult, adminAction, fd } from "@/modules/admin/guard";
import type { ProcessingStage } from "@/modules/inquiry/domain/processing";
import type { InquiryStatus } from "@/modules/inquiry/domain/status";
import {
  addInquiryNote,
  assignInquiry,
  changeInquiryStatus,
  createManualInquiry,
  markDeliveryChecked,
  updateProcessingStage,
} from "@/modules/inquiry/server/admin";

type R = ActionResult | null;

export async function changeStatusAction(_p: R, form: FormData): Promise<ActionResult> {
  return adminAction("inquiry.process", async (actor) => {
    await changeInquiryStatus(db, actor, {
      code: fd.str(form, "code"),
      toStatus: fd.str(form, "toStatus") as InquiryStatus,
      expectedStatus: fd.str(form, "expectedStatus") as InquiryStatus,
      note: fd.opt(form, "note") ?? undefined,
      cancelReason: fd.opt(form, "cancelReason") ?? undefined,
    });
    refresh();
    return { ok: true, message: "Đã cập nhật trạng thái." };
  });
}

export async function deliveryCheckAction(_p: R, form: FormData): Promise<ActionResult> {
  return adminAction("inquiry.process", async (actor) => {
    await markDeliveryChecked(db, actor, {
      code: fd.str(form, "code"),
      note: fd.opt(form, "note") ?? undefined,
    });
    refresh();
    return { ok: true, message: "Đã xác nhận khả năng giao." };
  });
}

export async function processingAction(_p: R, form: FormData): Promise<ActionResult> {
  return adminAction("inquiry.process", async (actor) => {
    await updateProcessingStage(db, actor, {
      code: fd.str(form, "code"),
      itemId: fd.str(form, "itemId"),
      toStage: fd.str(form, "toStage") as ProcessingStage,
    });
    refresh();
    return { ok: true };
  });
}

export async function noteAction(_p: R, form: FormData): Promise<ActionResult> {
  return adminAction("inquiry.process", async (actor) => {
    await addInquiryNote(db, actor, { code: fd.str(form, "code"), body: fd.str(form, "body") });
    refresh();
    return { ok: true, message: "Đã thêm ghi chú." };
  });
}

export async function assignAction(_p: R, form: FormData): Promise<ActionResult> {
  return adminAction(null, async (actor) => {
    const userId = fd.str(form, "userId");
    await assignInquiry(db, actor, {
      code: fd.str(form, "code"),
      userId: userId === "me" ? actor.id : userId || null,
    });
    refresh();
    return { ok: true, message: "Đã cập nhật người xử lý." };
  });
}

/**
 * Đơn thủ công nhiều dòng (D-047): ô số lượng tên "qty.<MÃ>.<id loại | ->.<LIVE | BUTCHER | ->".
 * Ô trống/0 = không chọn. Lỗi theo dòng (items.N.*) được đổi về đúng tên ô để hiện cạnh ô đó.
 */
export async function createManualAction(_p: R, form: FormData): Promise<ActionResult> {
  const result = await adminAction<{ code: string }>("inquiry.create_manual", async (actor) => {
    const lines: {
      field: string;
      productCode: ProductCode;
      variantId: string | null;
      serviceType: ServiceType | null;
      quantity: number;
    }[] = [];
    for (const [field, value] of form.entries()) {
      if (typeof value !== "string" || !field.startsWith("qty.")) continue;
      const raw = value.trim();
      if (raw === "" || raw === "0") continue;
      const [, code, variant, st] = field.split(".");
      // Bỏ qua tên ô lạ (không khớp mẫu) – dữ liệu còn lại vẫn được Zod/DB kiểm tra.
      if (!PRODUCT_CODES.includes(code as ProductCode)) continue;
      if (st !== "-" && !SERVICE_TYPES.includes(st as ServiceType)) continue;
      lines.push({
        field,
        productCode: code as ProductCode,
        variantId: variant && variant !== "-" ? variant : null,
        serviceType: st === "-" ? null : (st as ServiceType),
        quantity: Number(raw),
      });
    }
    try {
      const r = await createManualInquiry(db, actor, {
        customerName: fd.str(form, "customerName"),
        phone: fd.str(form, "phone"),
        items: lines.map(({ productCode, variantId, quantity, serviceType }) => ({
          productCode,
          variantId,
          quantity,
          serviceType,
        })),
        provinceCode: fd.str(form, "provinceCode"),
        districtCode: fd.str(form, "districtCode"),
        wardCode: fd.opt(form, "wardCode"),
        address: fd.str(form, "address"),
        note: fd.opt(form, "note"),
        source: fd.str(form, "source") as "PHONE",
      });
      return { ok: true, data: r };
    } catch (e) {
      if (!(e instanceof AppError) || !e.details.fields) throw e;
      const fields: Record<string, string> = {};
      for (const [k, v] of Object.entries(e.details.fields)) {
        const m = /^items\.(\d+)\./.exec(k);
        const line = m ? lines[Number(m[1])] : undefined;
        fields[line ? line.field : k] ??= v;
      }
      throw new AppError(e.code, e.message, { ...e.details, fields });
    }
  });
  if (result.ok && result.data) redirect(`/admin/yeu-cau/${result.data.code}?tao-moi=1`);
  return result as ActionResult;
}
