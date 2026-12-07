/**
 * Tiện ích dùng chung cho service Admin: kiểm tra quyền, Zod cho ô văn bản, diff để ghi audit.
 */
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { can, type Permission, type Role } from "@/modules/auth/domain/permissions";

export interface Actor {
  id: string;
  role: Role;
  ipHash?: string | null;
}

export function assertCan(actor: Actor, permission: Permission, message?: string): void {
  if (!can(actor.role, permission)) {
    throw new AppError("FORBIDDEN", message ?? "Bạn không có quyền thực hiện thao tác này.");
  }
}

/** Ô văn bản tùy chọn: trim, rỗng → null. */
export const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Tối đa ${max} ký tự.`)
    .nullish()
    .transform((v) => (v ? v : null));

export const reqText = (min: number, max: number, label: string) =>
  z
    .string({ error: `Vui lòng nhập ${label}.` })
    .trim()
    .min(min, `${label[0]?.toUpperCase()}${label.slice(1)} cần ít nhất ${min} ký tự.`)
    .max(max, `Tối đa ${max} ký tự.`);

/** Giá VNĐ nhập dạng "1.250.000" / "1250000" / rỗng → bigint | null. */
export const priceInput = z
  .union([z.string(), z.number(), z.bigint()])
  .nullish()
  .transform((v, ctx) => {
    if (v === null || v === undefined || v === "") return null;
    const digits = String(v).replace(/[.\s,đ]/g, "");
    if (!/^\d{1,11}$/.test(digits)) {
      ctx.addIssue({ code: "custom", message: "Giá chỉ gồm chữ số (VNĐ)." });
      return z.NEVER;
    }
    const n = BigInt(digits);
    if (n <= 0n) {
      ctx.addIssue({ code: "custom", message: "Giá phải lớn hơn 0." });
      return z.NEVER;
    }
    return n;
  });

/** Chuyển lỗi Zod thành map field → thông điệp (khóa là đường dẫn "a.b.0"). */
export function zodFields(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of error.issues) out[i.path.join(".") || "_form"] ??= i.message;
  return out;
}

export function parseOrThrow<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const r = schema.safeParse(input);
  if (!r.success)
    throw new AppError("VALIDATION_ERROR", "Dữ liệu chưa hợp lệ.", { fields: zodFields(r.error) });
  return r.data;
}

/** Chỉ giữ các trường thay đổi – ghi audit gọn. */
export function diff<T extends Record<string, unknown>>(before: T, after: Partial<T>) {
  const b: Record<string, unknown> = {};
  const a: Record<string, unknown> = {};
  for (const k of Object.keys(after)) {
    const x = before[k];
    const y = after[k];
    if (JSON.stringify(x, big) !== JSON.stringify(y, big)) {
      b[k] = x;
      a[k] = y;
    }
  }
  return { before: b, after: a, changed: Object.keys(a) };
}

function big(_k: string, v: unknown) {
  return typeof v === "bigint" ? v.toString() : v instanceof Date ? v.toISOString() : v;
}
