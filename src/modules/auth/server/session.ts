/**
 * Phiên đăng nhập lưu DB (D-004). Cookie chứa token ngẫu nhiên 256-bit; DB chỉ lưu SHA-256 của token.
 */
import { createHash, randomBytes } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import type { Role } from "../domain/permissions";
import { SESSION_TOUCH_MS, sessionExpiry } from "../domain/policy";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  mustChangePassword: boolean;
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(
  db: Pick<PrismaClient, "session">,
  userId: string,
  meta: { ipHash: string | null; userAgent: string | null; now: Date },
): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = sessionExpiry(meta.now, meta.now);
  await db.session.create({
    data: {
      id: hashToken(token),
      userId,
      createdAt: meta.now,
      lastSeenAt: meta.now,
      expiresAt,
      ipHash: meta.ipHash,
      userAgent: meta.userAgent?.slice(0, 300) ?? null,
    },
  });
  return { token, expiresAt };
}

/** Trả user nếu phiên hợp lệ; gia hạn trượt; xóa phiên hết hạn hoặc của tài khoản bị khóa. */
export async function validateSession(
  db: Pick<PrismaClient, "session">,
  token: string,
  now: Date = new Date(),
): Promise<{ user: SessionUser; sessionId: string; expiresAt: Date } | null> {
  if (!token || token.length > 100) return null;
  const id = hashToken(token);
  const session = await db.session.findUnique({
    where: { id },
    include: {
      user: {
        select: { id: true, email: true, name: true, role: true, isActive: true, mustChangePassword: true },
      },
    },
  });
  if (!session) return null;
  if (session.expiresAt.getTime() <= now.getTime() || !session.user.isActive) {
    await db.session.deleteMany({ where: { id } });
    return null;
  }
  let expiresAt = session.expiresAt;
  if (now.getTime() - session.lastSeenAt.getTime() > SESSION_TOUCH_MS) {
    expiresAt = sessionExpiry(session.createdAt, now);
    await db.session.update({ where: { id }, data: { lastSeenAt: now, expiresAt } });
  }
  const { id: uid, email, name, role, mustChangePassword } = session.user;
  return { user: { id: uid, email, name, role, mustChangePassword }, sessionId: id, expiresAt };
}

export async function revokeSession(db: Pick<PrismaClient, "session">, token: string): Promise<void> {
  await db.session.deleteMany({ where: { id: hashToken(token) } });
}

export async function revokeAllSessions(
  db: Pick<PrismaClient, "session">,
  userId: string,
  exceptSessionId?: string,
): Promise<number> {
  const r = await db.session.deleteMany({
    where: { userId, ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}) },
  });
  return r.count;
}

export async function pruneExpiredSessions(db: Pick<PrismaClient, "session">, now = new Date()) {
  return db.session.deleteMany({ where: { expiresAt: { lt: now } } });
}
