"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { type ActionResult, adminAction, fd } from "@/modules/admin/guard";
import { SHIPPING_CATEGORIES } from "@/modules/product/domain/catalog";
import { saveShippingRule } from "@/modules/shipping/server";

type R = ActionResult | null;

/** Lưu các ô của một tỉnh; chỉ ghi ô có thay đổi so với giá trị lúc mở trang. */
export async function saveProvinceShippingAction(_p: R, form: FormData): Promise<ActionResult> {
  return adminAction("shipping.edit", async (actor) => {
    const provinceCode = fd.str(form, "provinceCode");
    let n = 0;
    for (const cat of SHIPPING_CATEGORIES) {
      const support = fd.str(form, `support.${cat}`);
      const note = fd.opt(form, `note.${cat}`);
      if (
        support === fd.str(form, `orig.support.${cat}`) &&
        (note ?? "") === fd.str(form, `orig.note.${cat}`)
      )
        continue;
      await saveShippingRule(db, actor, {
        provinceCode,
        shippingCategory: cat,
        support: support as "SUPPORTED",
        note: support ? note : null,
      });
      n++;
    }
    if (n === 0) return { ok: true, message: "Không có thay đổi." };
    refresh();
    return { ok: true, message: "Đã lưu." };
  });
}
