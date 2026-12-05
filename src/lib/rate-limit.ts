/**
 * Rate limit cửa sổ cố định trên PostgreSQL (D-005: không Redis). Một câu lệnh UPSERT nguyên tử,
 * an toàn khi nhiều request đồng thời. Khóa nên là hash (không chứa SĐT/IP thô).
 */
import type { PrismaClient } from "@/generated/prisma/client";

export interface RateLimitRule {
  limit: number;
  windowSec: number;
}

export type RateLimitResult =
  { ok: true; count: number } | { ok: false; count: number; retryAfterSec: number };

type RawDb = Pick<PrismaClient, "$queryRaw" | "$executeRaw">;

/** Mặc định theo api-specification.md §2 và §3. */
export const RATE_LIMITS = {
  inquiryPerIp: { limit: 5, windowSec: 10 * 60 },
  inquiryPerPhone: { limit: 3, windowSec: 60 * 60 },
  loginPerIpEmail: { limit: 5, windowSec: 15 * 60 },
} as const satisfies Record<string, RateLimitRule>;

export async function hitRateLimit(
  db: RawDb,
  key: string,
  rule: RateLimitRule,
  now: Date = new Date(),
): Promise<RateLimitResult> {
  const rows = await db.$queryRaw<{ count: number; window_start: Date }[]>`
    INSERT INTO rate_limit_buckets (key, count, window_start)
    VALUES (${key}, 1, ${now})
    ON CONFLICT (key) DO UPDATE SET
      count = CASE
        WHEN rate_limit_buckets.window_start <= ${now}::timestamptz - (${rule.windowSec}::int * interval '1 second')
        THEN 1 ELSE rate_limit_buckets.count + 1 END,
      window_start = CASE
        WHEN rate_limit_buckets.window_start <= ${now}::timestamptz - (${rule.windowSec}::int * interval '1 second')
        THEN ${now}::timestamptz ELSE rate_limit_buckets.window_start END
    RETURNING count, window_start`;
  const row = rows[0];
  if (!row) throw new Error("rate limit: không có kết quả");
  const count = Number(row.count);
  if (count <= rule.limit) return { ok: true, count };
  const resetAt = new Date(row.window_start).getTime() + rule.windowSec * 1000;
  return { ok: false, count, retryAfterSec: Math.max(1, Math.ceil((resetAt - now.getTime()) / 1000)) };
}

/** Xóa bucket đã hết hạn lâu (chạy định kỳ cùng script dispatch). */
export async function pruneRateLimits(db: RawDb, olderThanSec = 24 * 60 * 60, now = new Date()) {
  return db.$executeRaw`
    DELETE FROM rate_limit_buckets
    WHERE window_start < ${now}::timestamptz - (${olderThanSec}::int * interval '1 second')`;
}
