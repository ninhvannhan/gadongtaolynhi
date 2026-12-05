/**
 * Lớp Next.js cho xác thực: đọc cookie phiên, kiểm tra quyền trong Server Component / Server Action.
 * Trang đăng nhập & giao diện Admin dùng các hàm này ở Phase 5.
 */
import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { can, type Permission } from "../domain/permissions";
import { type SessionUser, validateSession } from "./session";

/** `__Host-` bắt buộc Secure + path=/ + không Domain → chống ghi đè cookie từ subdomain. */
export function sessionCookieName(): string {
  return getServerEnv().SITE_URL.startsWith("https://") ? "__Host-gdt_session" : "gdt_session";
}

export async function setSessionCookie(token: string, expiresAt: Date): Promise<void> {
  const secure = getServerEnv().SITE_URL.startsWith("https://");
  (await cookies()).set(sessionCookieName(), token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).delete(sessionCookieName());
}

export const getCurrentSession = cache(
  async (): Promise<{ user: SessionUser; sessionId: string; token: string } | null> => {
    const token = (await cookies()).get(sessionCookieName())?.value;
    if (!token) return null;
    const result = await validateSession(db, token);
    return result ? { user: result.user, sessionId: result.sessionId, token } : null;
  },
);

export async function requireUser(): Promise<SessionUser & { sessionId: string }> {
  const s = await getCurrentSession();
  if (!s) throw new AppError("UNAUTHENTICATED", "Vui lòng đăng nhập.");
  return { ...s.user, sessionId: s.sessionId };
}

export async function requirePermission(
  permission: Permission,
): Promise<SessionUser & { sessionId: string }> {
  const user = await requireUser();
  if (!can(user.role, permission))
    throw new AppError("FORBIDDEN", "Bạn không có quyền thực hiện thao tác này.");
  return user;
}
