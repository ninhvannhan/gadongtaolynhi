/**
 * Ghi audit log (security-backup.md §5). Bảng chỉ-thêm (trigger chặn sửa/xóa).
 * Không ghi mật khẩu/token; dữ liệu khách chỉ ghi các trường thay đổi cần thiết.
 */
import type { Prisma } from "@/generated/prisma/client";

export interface AuditEntry {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  ipHash?: string | null;
  at?: Date;
}

type AuditDb = Pick<Prisma.TransactionClient, "auditLog">;

const json = (v: unknown) =>
  v === undefined ? undefined : (JSON.parse(JSON.stringify(v, bigintSafe)) as Prisma.InputJsonValue);
function bigintSafe(_k: string, v: unknown) {
  return typeof v === "bigint" ? v.toString() : v;
}

export async function writeAudit(db: AuditDb, e: AuditEntry): Promise<void> {
  await db.auditLog.create({
    data: {
      actorId: e.actorId,
      action: e.action,
      entityType: e.entityType,
      entityId: e.entityId ?? null,
      before: json(e.before),
      after: json(e.after),
      ipHash: e.ipHash ?? null,
      ...(e.at ? { createdAt: e.at } : {}),
    },
  });
}
