"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { clientIp, saltedHash } from "@/lib/request";
import { adminAction, type ActionResult, fd, LOGIN_PATH } from "@/modules/admin/guard";
import { clearSessionCookie, getCurrentSession, setSessionCookie } from "@/modules/auth/server/current-user";
import { LOGIN_MESSAGES, login } from "@/modules/auth/server/login";
import { revokeAllSessions, revokeSession } from "@/modules/auth/server/session";
import { changePassword } from "@/modules/auth/server/users";

function safeNext(v: string): string {
  return v.startsWith("/admin") && !v.startsWith("//") && !v.includes("\\") ? v : "/admin";
}

export async function loginAction(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const env = getServerEnv();
  const h = await headers();
  const ip = clientIp(h, env.TRUST_PROXY);
  const email = fd.str(form, "email");
  const password = fd.str(form, "password");
  if (!email.trim() || !password) {
    return {
      ok: false,
      message: "Vui lòng nhập email và mật khẩu.",
      fields: {
        ...(email.trim() ? {} : { email: "Vui lòng nhập email." }),
        ...(password ? {} : { password: "Vui lòng nhập mật khẩu." }),
      },
    };
  }
  const r = await login(
    db,
    { email, password: password.slice(0, 200) },
    {
      now: new Date(),
      ipHash: ip ? saltedHash(ip, env.IP_HASH_SALT) : null,
      userAgent: h.get("user-agent"),
      salt: env.IP_HASH_SALT,
    },
  );
  if (!r.ok) return { ok: false, message: LOGIN_MESSAGES[r.error] };
  await setSessionCookie(r.token, r.expiresAt);
  redirect(r.user.mustChangePassword ? "/admin/tai-khoan?bat-buoc=1" : safeNext(fd.str(form, "next")));
}

export async function logoutAction(): Promise<void> {
  const s = await getCurrentSession();
  if (s) await revokeSession(db, s.token);
  await clearSessionCookie();
  redirect(LOGIN_PATH);
}

export async function logoutEverywhereAction(): Promise<void> {
  const s = await getCurrentSession();
  if (s) await revokeAllSessions(db, s.user.id);
  await clearSessionCookie();
  redirect(LOGIN_PATH);
}

export async function changePasswordAction(
  _prev: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const next = fd.str(form, "next");
  if (next !== fd.str(form, "confirm")) {
    return {
      ok: false,
      message: "Mật khẩu nhập lại không khớp.",
      fields: { confirm: "Không khớp mật khẩu mới." },
    };
  }
  return adminAction(
    null,
    async (_actor, user) => {
      await changePassword(
        db,
        { id: user.id, sessionId: user.sessionId },
        { current: fd.str(form, "current"), next },
      );
      if (user.mustChangePassword) redirect("/admin");
      return { ok: true, message: "Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất." };
    },
    { allowMustChangePassword: true },
  );
}
