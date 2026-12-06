/**
 * Tiện ích request phía server: IP (chỉ tin header khi chạy sau Nginx), hash có salt, kiểm tra Origin.
 */
import { createHash, randomUUID } from "node:crypto";

/**
 * IP khách. Chỉ đọc header khi được cấu hình tin tưởng:
 *  - TRUST_PROXY=true: X-Real-IP / X-Forwarded-For (Nginx ghi đè các header này);
 *  - TRUST_PROXY=cloudflare: chỉ CF-Connecting-IP (Cloudflare luôn ghi đè, khách không giả được).
 */
export function clientIp(headers: Headers, trustProxy: boolean | "cloudflare"): string | null {
  if (!trustProxy) return null;
  if (trustProxy === "cloudflare") return headers.get("cf-connecting-ip")?.trim().slice(0, 64) || null;
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real.slice(0, 64);
  const first = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return first ? first.slice(0, 64) : null;
}

/** SHA-256(salt:value) – dùng cho IP, khóa rate limit theo SĐT/email. Không đảo ngược được. */
export function saltedHash(value: string, salt: string): string {
  return createHash("sha256").update(`${salt}:${value}`).digest("hex");
}

/**
 * Chống CSRF cho Route Handler POST (security-backup §1): từ chối request cross-site.
 * Cho phép khi Origin khớp SITE_URL hoặc khớp chính Host của request.
 */
export function isSameOriginRequest(headers: Headers, siteUrl: string): boolean {
  const fetchSite = headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") return false;
  const origin = headers.get("origin");
  if (!origin) return true;
  try {
    const o = new URL(origin);
    return o.origin === new URL(siteUrl).origin || o.host === headers.get("host");
  } catch {
    return false;
  }
}

export function newRequestId(): string {
  return randomUUID();
}
