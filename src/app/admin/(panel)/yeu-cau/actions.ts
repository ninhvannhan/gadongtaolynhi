"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { db } from "@/lib/db";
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

export async function createManualAction(_p: R, form: FormData): Promise<ActionResult> {
  const result = await adminAction<{ code: string }>("inquiry.create_manual", async (actor) => {
    const productCode = fd.str(form, "productCode");
    const r = await createManualInquiry(db, actor, {
      customerName: fd.str(form, "customerName"),
      phone: fd.str(form, "phone"),
      items: [
        {
          productCode: productCode as "GA_U_MUOI",
          quantity: Number(fd.str(form, "quantity")),
          serviceType: (fd.opt(form, "serviceType") as "LIVE" | "BUTCHER" | null) ?? null,
        },
      ],
      provinceCode: fd.str(form, "provinceCode"),
      wardCode: fd.opt(form, "wardCode"),
      address: fd.str(form, "address"),
      note: fd.opt(form, "note"),
      source: fd.str(form, "source") as "PHONE",
    });
    return { ok: true, data: r };
  });
  if (result.ok && result.data) redirect(`/admin/yeu-cau/${result.data.code}?tao-moi=1`);
  return result as ActionResult;
}
