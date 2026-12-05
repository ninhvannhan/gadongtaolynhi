/**
 * Đăng nhập Admin (docs/user-flows.md §6): rate limit IP+email → kiểm tra khóa → argon2id → phiên mới.
 * Thông báo lỗi chung chung, không tiết lộ email nào tồn tại.
 */
import type { PrismaClient } from "@/generated/prisma/client";
import { hitRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { saltedHash } from "@/lib/request";
import { writeAudit } from "@/modules/audit/audit";
import { afterFailedLogin, isLocked, normalizeEmail } from "../domain/policy";
import { verifyAgainstDummy, verifyPassword } from "./password";
import { createSession, type SessionUser } from "./session";

export const LOGIN_MESSAGES = {
  INVALID_CREDENTIALS: "Email hoặc mật khẩu không đúng.",
  LOCKED: "Tài khoản tạm khóa do đăng nhập sai nhiều lần. Vui lòng thử lại sau 15 phút.",
  RATE_LIMITED: "Bạn thử đăng nhập quá nhiều lần. Vui lòng thử lại sau ít phút.",
} as const;

export type LoginResult =
  | { ok: true; token: string; expiresAt: Date; user: SessionUser }
  | { ok: false; error: keyof typeof LOGIN_MESSAGES; retryAfterSec?: number };

export interface LoginContext {
  now: Date;
  ipHash: string | null;
  userAgent: string | null;
  /** Salt để băm email trong khóa rate limit. */
  salt: string;
}

export async function login(
  db: PrismaClient,
  input: { email: string; password: string },
  ctx: LoginContext,
): Promise<LoginResult> {
  const email = normalizeEmail(input.email).slice(0, 254);
  const limit = await hitRateLimit(
    db,
    `login:${ctx.ipHash ?? "unknown"}:${saltedHash(email, ctx.salt)}`,
    RATE_LIMITS.loginPerIpEmail,
    ctx.now,
  );
  if (!limit.ok) return { ok: false, error: "RATE_LIMITED", retryAfterSec: limit.retryAfterSec };

  const user = await db.user.findUnique({ where: { email } });
  if (!user || !user.isActive) {
    await verifyAgainstDummy(input.password);
    await writeAudit(db, {
      actorId: null,
      action: "auth.login_failed",
      entityType: "user",
      after: { reason: user ? "inactive" : "unknown_email" },
      ipHash: ctx.ipHash,
      at: ctx.now,
    });
    return { ok: false, error: "INVALID_CREDENTIALS" };
  }

  if (isLocked(user.lockedUntil, ctx.now)) return { ok: false, error: "LOCKED" };

  if (!(await verifyPassword(user.passwordHash, input.password))) {
    const next = afterFailedLogin(user.failedLoginCount, ctx.now);
    await db.user.update({ where: { id: user.id }, data: next });
    await writeAudit(db, {
      actorId: null,
      action: next.lockedUntil ? "auth.locked" : "auth.login_failed",
      entityType: "user",
      entityId: user.id,
      after: { reason: "wrong_password" },
      ipHash: ctx.ipHash,
      at: ctx.now,
    });
    return { ok: false, error: next.lockedUntil ? "LOCKED" : "INVALID_CREDENTIALS" };
  }

  await db.user.update({
    where: { id: user.id },
    data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: ctx.now },
  });
  const session = await createSession(db, user.id, ctx);
  await writeAudit(db, {
    actorId: user.id,
    action: "auth.login",
    entityType: "user",
    entityId: user.id,
    ipHash: ctx.ipHash,
    at: ctx.now,
  });
  return {
    ok: true,
    token: session.token,
    expiresAt: session.expiresAt,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
    },
  };
}
