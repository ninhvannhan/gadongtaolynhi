/**
 * Chính sách mật khẩu, phiên đăng nhập, khóa tài khoản (security-backup.md §1, §3; api-specification.md §3).
 */
export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

/** Danh sách ngắn mật khẩu phổ biến (so sánh không phân biệt hoa thường). */
const COMMON = new Set([
  "123456789012",
  "1234567890123",
  "password1234",
  "password12345",
  "qwertyuiop12",
  "matkhau12345",
  "matkhau123456",
  "admin1234567",
  "administrator",
  "gadongtao123",
  "gadongtao1234",
  "iloveyou1234",
  "abc123456789",
  "aaaaaaaaaaaa",
  "111111111111",
]);

export type PasswordPolicyError = "TOO_SHORT" | "TOO_LONG" | "SAME_AS_EMAIL" | "TOO_COMMON";

export const PASSWORD_POLICY_MESSAGES: Record<PasswordPolicyError, string> = {
  TOO_SHORT: `Mật khẩu cần ít nhất ${PASSWORD_MIN} ký tự.`,
  TOO_LONG: `Mật khẩu tối đa ${PASSWORD_MAX} ký tự.`,
  SAME_AS_EMAIL: "Mật khẩu không được trùng với email.",
  TOO_COMMON: "Mật khẩu quá phổ biến, vui lòng chọn mật khẩu khác.",
};

export function checkPasswordPolicy(password: string, email: string): PasswordPolicyError | null {
  if ([...password].length < PASSWORD_MIN) return "TOO_SHORT";
  if ([...password].length > PASSWORD_MAX) return "TOO_LONG";
  const lower = password.toLowerCase();
  const mail = email.trim().toLowerCase();
  if (lower === mail || lower === mail.split("@")[0]) return "SAME_AS_EMAIL";
  if (COMMON.has(lower) || /^(.)\1+$/.test(password)) return "TOO_COMMON";
  return null;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

// ---------------------------------------------------------------- Phiên
export const SESSION_IDLE_MS = 7 * 24 * 60 * 60 * 1000;
export const SESSION_ABSOLUTE_MS = 30 * 24 * 60 * 60 * 1000;
/** Chỉ ghi lại last_seen khi đã qua khoảng này – tránh ghi DB ở mọi request. */
export const SESSION_TOUCH_MS = 60 * 60 * 1000;

/** Hết hạn trượt 7 ngày nhưng không quá 30 ngày kể từ lúc đăng nhập. */
export function sessionExpiry(createdAt: Date, lastSeenAt: Date): Date {
  return new Date(
    Math.min(lastSeenAt.getTime() + SESSION_IDLE_MS, createdAt.getTime() + SESSION_ABSOLUTE_MS),
  );
}

// ---------------------------------------------------------------- Khóa tạm
export const MAX_FAILED_LOGINS = 10;
export const LOCK_DURATION_MS = 15 * 60 * 1000;

export function isLocked(lockedUntil: Date | null, now: Date): boolean {
  return !!lockedUntil && lockedUntil.getTime() > now.getTime();
}

/** Sau lần sai thứ MAX_FAILED_LOGINS → khóa LOCK_DURATION_MS và đặt lại bộ đếm. */
export function afterFailedLogin(
  failedCount: number,
  now: Date,
): { failedLoginCount: number; lockedUntil: Date | null } {
  const next = failedCount + 1;
  if (next >= MAX_FAILED_LOGINS) {
    return { failedLoginCount: 0, lockedUntil: new Date(now.getTime() + LOCK_DURATION_MS) };
  }
  return { failedLoginCount: next, lockedUntil: null };
}
