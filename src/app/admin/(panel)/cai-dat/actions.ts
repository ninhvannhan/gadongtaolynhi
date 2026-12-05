"use server";

import { refresh, updateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache";
import { db } from "@/lib/db";
import { type ActionResult, adminAction, fd } from "@/modules/admin/guard";
import {
  EDITABLE_SETTING_KEYS,
  OWNER_CONFIRM_KEYS,
  SOCIAL_KEYS,
  updateSiteSettings,
} from "@/modules/content/server/admin";

type R = ActionResult | null;

export async function updateSettingsAction(_p: R, form: FormData): Promise<ActionResult> {
  return adminAction("settings.edit", async (actor) => {
    const confirmed: Record<string, boolean> = {};
    // Chỉ gửi trạng thái xác nhận khi ô xác nhận có trên form (OWNER) – người khác để service tự xử lý.
    if (form.get("_confirmable") === "1") {
      for (const k of OWNER_CONFIRM_KEYS) confirmed[k] = fd.bool(form, `confirmed.${k}`);
    }
    const r = await updateSiteSettings(db, actor, {
      values: Object.fromEntries(EDITABLE_SETTING_KEYS.map((k) => [k, fd.str(form, k)])),
      social: Object.fromEntries(SOCIAL_KEYS.map((k) => [k, fd.str(form, `social.${k}`)])),
      confirmed,
    });
    if (r.changed.length === 0) return { ok: true, message: "Không có thay đổi." };
    updateTag(CACHE_TAGS.settings);
    refresh();
    return { ok: true, message: "Đã lưu cài đặt." };
  });
}
