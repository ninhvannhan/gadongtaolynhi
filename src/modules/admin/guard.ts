/**
 * Bảo vệ trang & Server Action Admin. Mỗi PAGE tự gọi requireAdminPage() (layout không chạy lại khi
 * chuyển trang nên không dùng làm ranh giới bảo mật). Mỗi ACTION đi qua adminAction().
 */
import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getServerEnv } from "@/lib/env";
import { AppError, isAppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { clientIp, newRequestId, saltedHash } from "@/lib/request";
import { can, type Permission } from "@/modules/auth/domain/permissions";
import { getCurrentSession } from "@/modules/auth/server/current-user";
import type { SessionUser } from "@/modules/auth/server/session";
import type { Actor } from "./common";

export const LOGIN_PATH = "/admin/dang-nhap";
export const ACCOUNT_PATH = "/admin/tai-khoan";

export type AdminUser = SessionUser & { sessionId: string };

export async function requireAdminPage(opts: { permission?: Permission | Permission[]; path: string }) {
  const s = await getCurrentSession();
  if (!s) redirect(`${LOGIN_PATH}?next=${encodeURIComponent(opts.path)}`);
  if (s.user.mustChangePassword && opts.path !== ACCOUNT_PATH) redirect(`${ACCOUNT_PATH}?bat-buoc=1`);
  const perms = opts.permission ? ([] as Permission[]).concat(opts.permission) : [];
  if (perms.length && !perms.some((p) => can(s.user.role, p))) redirect("/admin?khong-co-quyen=1");
  return { ...s.user, sessionId: s.sessionId } satisfies AdminUser;
}

export async function actorFromRequest(user: SessionUser): Promise<Actor> {
  const env = getServerEnv();
  const ip = clientIp(await headers(), env.TRUST_PROXY);
  return { id: user.id, role: user.role, ipHash: ip ? saltedHash(ip, env.IP_HASH_SALT) : null };
}

export type ActionResult<T = undefined> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; message: string; fields?: Record<string, string> };

/**
 * Bọc Server Action: xác thực, (tùy chọn) kiểm quyền, chặn khi phải đổi mật khẩu, chuyển lỗi thành
 * kết quả hiển thị được. Lỗi lạ → log kèm requestId, trả thông điệp chung.
 */
export async function adminAction<T>(
  permission: Permission | null,
  fn: (actor: Actor, user: AdminUser) => Promise<ActionResult<T> | void>,
  opts: { allowMustChangePassword?: boolean } = {},
): Promise<ActionResult<T>> {
  try {
    const s = await getCurrentSession();
    if (!s) throw new AppError("UNAUTHENTICATED", "Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.");
    if (s.user.mustChangePassword && !opts.allowMustChangePassword) {
      throw new AppError("FORBIDDEN", "Vui lòng đổi mật khẩu trước khi thao tác.");
    }
    if (permission && !can(s.user.role, permission)) {
      throw new AppError("FORBIDDEN", "Bạn không có quyền thực hiện thao tác này.");
    }
    const user = { ...s.user, sessionId: s.sessionId };
    return (await fn(await actorFromRequest(user), user)) ?? { ok: true };
  } catch (e) {
    if (isAppError(e)) return { ok: false, message: e.message, fields: e.details.fields };
    // redirect()/notFound() của Next phải được ném tiếp
    if (e && typeof e === "object" && "digest" in e) throw e;
    const requestId = newRequestId();
    logger.error({ err: e, requestId }, "admin.action.error");
    return { ok: false, message: `Có lỗi hệ thống (mã ${requestId.slice(0, 8)}). Vui lòng thử lại.` };
  }
}

// ---------------------------------------------------------------- Đọc FormData
export const fd = {
  str: (f: FormData, k: string) => {
    const v = f.get(k);
    return typeof v === "string" ? v : "";
  },
  bool: (f: FormData, k: string) => f.get(k) === "on" || f.get(k) === "true",
  opt: (f: FormData, k: string) => {
    const v = f.get(k);
    return typeof v === "string" && v.trim() ? v : null;
  },
};
