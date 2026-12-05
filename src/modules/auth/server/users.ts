/**
 * Tạo OWNER đầu tiên (CLI) và đổi mật khẩu. Quản lý người dùng đầy đủ làm ở Phase 5 cùng giao diện.
 */
import type { PrismaClient } from "@/generated/prisma/client";
import { AppError } from "@/lib/errors";
import { writeAudit } from "@/modules/audit/audit";
import { checkPasswordPolicy, normalizeEmail, PASSWORD_POLICY_MESSAGES } from "../domain/policy";
import { hashPassword, verifyPassword } from "./password";
import { revokeAllSessions } from "./session";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Chỉ chạy được khi hệ thống CHƯA có OWNER (security-backup §3: không mật khẩu mặc định). */
export async function createFirstOwner(
  db: PrismaClient,
  input: { email: string; name: string; password: string },
): Promise<{ id: string; email: string }> {
  const email = normalizeEmail(input.email);
  const name = input.name.trim();
  if (!EMAIL_RE.test(email) || email.length > 254)
    throw new AppError("VALIDATION_ERROR", "Email không hợp lệ.");
  if (name.length < 2 || name.length > 80) throw new AppError("VALIDATION_ERROR", "Tên cần 2–80 ký tự.");
  const policy = checkPasswordPolicy(input.password, email);
  if (policy) throw new AppError("VALIDATION_ERROR", PASSWORD_POLICY_MESSAGES[policy]);

  const passwordHash = await hashPassword(input.password);
  return db.$transaction(async (tx) => {
    if ((await tx.user.count({ where: { role: "OWNER" } })) > 0) {
      throw new AppError("CONFLICT", "Đã có tài khoản OWNER. Dùng chức năng quản lý người dùng trong Admin.");
    }
    if (await tx.user.findUnique({ where: { email } })) throw new AppError("CONFLICT", "Email đã được dùng.");
    const user = await tx.user.create({ data: { email, name, role: "OWNER", passwordHash } });
    await writeAudit(tx, {
      actorId: null,
      action: "user.create_first_owner",
      entityType: "user",
      entityId: user.id,
      after: { role: "OWNER" },
    });
    return { id: user.id, email: user.email };
  });
}

export async function changePassword(
  db: PrismaClient,
  actor: { id: string; sessionId: string },
  input: { current: string; next: string },
): Promise<void> {
  const user = await db.user.findUnique({ where: { id: actor.id } });
  if (!user || !user.isActive) throw new AppError("UNAUTHENTICATED", "Phiên đăng nhập không hợp lệ.");
  if (!(await verifyPassword(user.passwordHash, input.current))) {
    throw new AppError("VALIDATION_ERROR", "Mật khẩu hiện tại không đúng.", {
      fields: { current: "Mật khẩu hiện tại không đúng." },
    });
  }
  const policy = checkPasswordPolicy(input.next, user.email);
  if (policy) {
    throw new AppError("VALIDATION_ERROR", PASSWORD_POLICY_MESSAGES[policy], {
      fields: { next: PASSWORD_POLICY_MESSAGES[policy] },
    });
  }
  if (await verifyPassword(user.passwordHash, input.next)) {
    throw new AppError("VALIDATION_ERROR", "Mật khẩu mới phải khác mật khẩu hiện tại.", {
      fields: { next: "Mật khẩu mới phải khác mật khẩu hiện tại." },
    });
  }
  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(input.next), mustChangePassword: false },
  });
  // Đăng xuất các thiết bị khác, giữ phiên hiện tại.
  await revokeAllSessions(db, user.id, actor.sessionId);
  await writeAudit(db, {
    actorId: user.id,
    action: "user.change_password",
    entityType: "user",
    entityId: user.id,
  });
}
