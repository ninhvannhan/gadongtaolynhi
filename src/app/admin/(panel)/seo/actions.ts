"use server";

import { refresh, updateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache";
import { db } from "@/lib/db";
import { type ActionResult, adminAction, fd } from "@/modules/admin/guard";
import { deleteRedirect, deleteSeo, saveRedirect, saveSeo } from "@/modules/content/server/admin";

type R = ActionResult | null;

export async function saveSeoAction(_p: R, form: FormData): Promise<ActionResult> {
  return adminAction("content.edit", async (actor) => {
    await saveSeo(db, actor, {
      path: fd.str(form, "path"),
      title: fd.opt(form, "title"),
      description: fd.opt(form, "description"),
      canonical: fd.opt(form, "canonical"),
      noindex: fd.bool(form, "noindex"),
    });
    updateTag(CACHE_TAGS.seo);
    refresh();
    return { ok: true, message: "Đã lưu SEO." };
  });
}

export async function deleteSeoAction(_p: R, form: FormData): Promise<ActionResult> {
  return adminAction("content.edit", async (actor) => {
    await deleteSeo(db, actor, fd.str(form, "path"));
    updateTag(CACHE_TAGS.seo);
    refresh();
    return { ok: true, message: "Đã xóa cấu hình SEO." };
  });
}

export async function saveRedirectAction(_p: R, form: FormData): Promise<ActionResult> {
  const id = fd.opt(form, "id");
  return adminAction("seo.redirects", async (actor) => {
    await saveRedirect(db, actor, {
      id,
      fromPath: fd.str(form, "fromPath"),
      toPath: fd.str(form, "toPath"),
      statusCode: fd.str(form, "statusCode") || 301,
      isActive: fd.bool(form, "isActive"),
    });
    updateTag(CACHE_TAGS.redirects);
    refresh();
    return { ok: true, message: id ? "Đã lưu chuyển hướng." : "Đã thêm chuyển hướng." };
  });
}

export async function deleteRedirectAction(_p: R, form: FormData): Promise<ActionResult> {
  return adminAction("seo.redirects", async (actor) => {
    await deleteRedirect(db, actor, fd.str(form, "id"));
    updateTag(CACHE_TAGS.redirects);
    refresh();
    return { ok: true, message: "Đã xóa chuyển hướng." };
  });
}
