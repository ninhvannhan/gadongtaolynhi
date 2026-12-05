"use server";

import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache";
import { db } from "@/lib/db";
import { type ActionResult, adminAction, fd } from "@/modules/admin/guard";
import { isLandingSectionKey } from "@/modules/content/landing-content";
import { contentFromForm } from "@/modules/content/landing-fields";
import { deleteFaq, saveFaq, updateLandingSection, updatePage } from "@/modules/content/server/admin";
import { AppError } from "@/lib/errors";

type R = ActionResult | null;

export async function updateSectionAction(_p: R, form: FormData): Promise<ActionResult> {
  return adminAction("content.edit", async (actor) => {
    const key = fd.str(form, "key");
    if (!isLandingSectionKey(key)) throw new AppError("NOT_FOUND", "Không có section này.");
    const r = await updateLandingSection(db, actor, {
      key,
      title: fd.opt(form, "title"),
      isVisible: fd.bool(form, "isVisible"),
      sortOrder: fd.str(form, "sortOrder"),
      content: contentFromForm(key, (n) => fd.opt(form, n)),
    });
    if (r.changed.length === 0) return { ok: true, message: "Không có thay đổi." };
    updateTag(CACHE_TAGS.landing);
    refresh();
    return { ok: true, message: "Đã lưu. Trang chủ đã cập nhật." };
  });
}

export async function saveFaqAction(_p: R, form: FormData): Promise<ActionResult> {
  const id = fd.opt(form, "id");
  const result = await adminAction<undefined>("content.edit", async (actor) => {
    await saveFaq(db, actor, {
      id,
      question: fd.str(form, "question"),
      answer: fd.str(form, "answer"),
      productId: fd.str(form, "productId"),
      sortOrder: fd.str(form, "sortOrder") || 0,
      status: fd.str(form, "status") as "DRAFT",
    });
    updateTag(CACHE_TAGS.faqs);
    refresh();
    return { ok: true, message: id ? "Đã lưu câu hỏi." : "Đã thêm câu hỏi." };
  });
  if (result.ok && !id) redirect("/admin/noi-dung/faq?them=1");
  return result;
}

export async function deleteFaqAction(_p: R, form: FormData): Promise<ActionResult> {
  const result = await adminAction("content.edit", async (actor) => {
    await deleteFaq(db, actor, fd.str(form, "id"));
    updateTag(CACHE_TAGS.faqs);
  });
  if (result.ok) redirect("/admin/noi-dung/faq?xoa=1");
  return result;
}

export async function updatePageAction(_p: R, form: FormData): Promise<ActionResult> {
  return adminAction("content.edit", async (actor) => {
    const r = await updatePage(db, actor, {
      id: fd.str(form, "id"),
      title: fd.str(form, "title"),
      body: fd.str(form, "body"),
      status: fd.str(form, "status") as "DRAFT",
      ownerConfirm: fd.bool(form, "ownerConfirm"),
    });
    if (r.changed.length === 0) return { ok: true, message: "Không có thay đổi." };
    updateTag(CACHE_TAGS.pages);
    refresh();
    return {
      ok: true,
      message: r.needsOwner
        ? "Đã lưu. Trang chưa hiển thị công khai cho tới khi chủ kinh doanh xác nhận."
        : "Đã lưu trang.",
    };
  });
}
