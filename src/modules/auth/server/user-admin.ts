/**
 * Quản lý người dùng (api-specification.md §6). OWNER/ADMIN; ADMIN không động tới tài khoản OWNER;
 * không ai tự khóa/hạ quyền mình; luôn còn ít nhất 1 OWNER đang hoạt động.
 * Mật khẩu tạm do người tạo nhập → người dùng bắt buộc đổi ở lần đăng nhập đầu.
 */
import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import { AppError } from "@/lib/errors";
import { type Actor, assertCan, parseOrThrow, reqText } from "@/modules/admin/common";
import { writeAudit } from "@/modules/audit/audit";
import { canManageUser, ROLES } from "../domain/permissions";
import { checkPasswordPolicy, PASSWORD_POLICY_MESSAGES } from "../domain/policy";
import { hashPassword } from "./password";
import { revokeAllSessions } from "./session";

export async function listUsers(db: PrismaClient, actor: Actor) {
  assertCan(actor, "user.manage");
  return db.user.findMany({
    orderBy: [{ isActive: "desc" }, { role: "asc" }, { name: "asc" }],
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      mustChangePassword: true,
      lockedUntil: true,
      lastLoginAt: true,
      createdAt: true,
    },
  });
}

function checkPassword(password: string, email: string) {
  const err = checkPasswordPolicy(password, email);
  if (err) {
    throw new AppError("VALIDATION_ERROR", PASSWORD_POLICY_MESSAGES[err], {
      fields: { password: PASSWORD_POLICY_MESSAGES[err] },
    });
  }
}

export const createUserInputSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Email chưa đúng.").max(254)),
  name: reqText(2, 80, "họ tên"),
  role: z.enum(ROLES),
  password: z.string().max(128),
});

export async function createUser(
  db: PrismaClient,
  actor: Actor,
  input: z.input<typeof createUserInputSchema>,
) {
  assertCan(actor, "user.manage");
  const data = parseOrThrow(createUserInputSchema, input);
  if (!canManageUser(actor.role, data.role)) {
    throw new AppError("FORBIDDEN", "Bạn không được tạo tài khoản với vai trò này.");
  }
  checkPassword(data.password, data.email);
  if (await db.user.findUnique({ where: { email: data.email } })) {
    throw new AppError("VALIDATION_ERROR", "Email đã được dùng.", {
      fields: { email: "Email đã được dùng." },
    });
  }
  const passwordHash = await hashPassword(data.password);
  return db.$transaction(async (tx) => {
    const u = await tx.user.create({
      data: { email: data.email, name: data.name, role: data.role, passwordHash, mustChangePassword: true },
    });
    await writeAudit(tx, {
      actorId: actor.id,
      action: "user.create",
      entityType: "user",
      entityId: u.id,
      after: { email: u.email, role: u.role },
      ipHash: actor.ipHash,
    });
    return { id: u.id };
  });
}

export const updateUserInputSchema = z.object({
  id: z.uuid(),
  name: reqText(2, 80, "họ tên"),
  role: z.enum(ROLES),
  isActive: z.boolean(),
});

export async function updateUser(
  db: PrismaClient,
  actor: Actor,
  input: z.input<typeof updateUserInputSchema>,
) {
  assertCan(actor, "user.manage");
  const data = parseOrThrow(updateUserInputSchema, input);
  return db.$transaction(async (tx) => {
    const target = await tx.user.findUnique({ where: { id: data.id } });
    if (!target) throw new AppError("NOT_FOUND", "Không tìm thấy người dùng.");
    if (!canManageUser(actor.role, target.role) || !canManageUser(actor.role, data.role)) {
      throw new AppError("FORBIDDEN", "Bạn không được sửa tài khoản/vai trò này.");
    }
    if (target.id === actor.id && (data.role !== target.role || !data.isActive)) {
      throw new AppError("VALIDATION_ERROR", "Không tự đổi vai trò hoặc tự khóa tài khoản của mình.");
    }
    const losesOwner =
      target.role === "OWNER" && target.isActive && (data.role !== "OWNER" || !data.isActive);
    if (losesOwner && (await tx.user.count({ where: { role: "OWNER", isActive: true } })) <= 1) {
      throw new AppError("VALIDATION_ERROR", "Phải còn ít nhất một OWNER đang hoạt động.");
    }
    const { id, ...next } = data;
    await tx.user.update({ where: { id }, data: next });
    if (next.role !== target.role || !next.isActive) await revokeAllSessions(tx, id);
    await writeAudit(tx, {
      actorId: actor.id,
      action: "user.update",
      entityType: "user",
      entityId: id,
      before: { name: target.name, role: target.role, isActive: target.isActive },
      after: next,
      ipHash: actor.ipHash,
    });
    return { id };
  });
}

export async function resetUserPassword(
  db: PrismaClient,
  actor: Actor,
  input: { id: string; password: string },
) {
  assertCan(actor, "user.manage");
  const target = await db.user.findUnique({ where: { id: input.id } });
  if (!target) throw new AppError("NOT_FOUND", "Không tìm thấy người dùng.");
  if (!canManageUser(actor.role, target.role) || target.id === actor.id) {
    throw new AppError(
      "FORBIDDEN",
      "Không đặt lại được mật khẩu tài khoản này (tự đổi mật khẩu ở trang Tài khoản).",
    );
  }
  checkPassword(input.password, target.email);
  const passwordHash = await hashPassword(input.password);
  await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: target.id },
      data: { passwordHash, mustChangePassword: true, failedLoginCount: 0, lockedUntil: null },
    });
    await revokeAllSessions(tx, target.id);
    await writeAudit(tx, {
      actorId: actor.id,
      action: "user.reset_password",
      entityType: "user",
      entityId: target.id,
      ipHash: actor.ipHash,
    });
  });
}
