"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { type ActionResult, adminAction, fd } from "@/modules/admin/guard";
import type { Role } from "@/modules/auth/domain/permissions";
import { createUser, resetUserPassword, updateUser } from "@/modules/auth/server/user-admin";

type R = ActionResult | null;

export async function createUserAction(_p: R, form: FormData): Promise<ActionResult> {
  return adminAction("user.manage", async (actor) => {
    await createUser(db, actor, {
      email: fd.str(form, "email"),
      name: fd.str(form, "name"),
      role: fd.str(form, "role") as Role,
      password: fd.str(form, "password"),
    });
    refresh();
    return {
      ok: true,
      message:
        "Đã tạo tài khoản. Hãy gửi mật khẩu tạm cho người dùng qua kênh riêng; họ phải đổi ở lần đăng nhập đầu.",
    };
  });
}

export async function updateUserAction(_p: R, form: FormData): Promise<ActionResult> {
  return adminAction("user.manage", async (actor) => {
    await updateUser(db, actor, {
      id: fd.str(form, "id"),
      name: fd.str(form, "name"),
      role: fd.str(form, "role") as Role,
      isActive: fd.bool(form, "isActive"),
    });
    refresh();
    return { ok: true, message: "Đã lưu." };
  });
}

export async function resetPasswordAction(_p: R, form: FormData): Promise<ActionResult> {
  return adminAction("user.manage", async (actor) => {
    await resetUserPassword(db, actor, { id: fd.str(form, "id"), password: fd.str(form, "password") });
    refresh();
    return { ok: true, message: "Đã đặt mật khẩu tạm và đăng xuất người dùng khỏi mọi thiết bị." };
  });
}
