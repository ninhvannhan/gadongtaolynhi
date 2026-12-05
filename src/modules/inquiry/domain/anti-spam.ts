/**
 * Kiểm tra chống spam không cần dịch vụ ngoài (FR-F08).
 * Rate limit nằm ở tầng hạ tầng (src/lib/rate-limit – Phase 4).
 */
export const MIN_FILL_MS = 3_000;
export const MAX_FORM_AGE_MS = 24 * 60 * 60 * 1000;

export type SpamVerdict =
  { ok: true } | { ok: false; reason: "HONEYPOT" | "TOO_FAST" | "FORM_EXPIRED" | "BAD_TIMESTAMP" };

export function checkSpamSignals(
  input: { honeypot?: string | null; startedAt: number },
  now: number,
): SpamVerdict {
  if (input.honeypot && input.honeypot.trim() !== "") return { ok: false, reason: "HONEYPOT" };
  if (!Number.isFinite(input.startedAt) || input.startedAt > now + 60_000)
    return { ok: false, reason: "BAD_TIMESTAMP" };
  const elapsed = now - input.startedAt;
  if (elapsed < MIN_FILL_MS) return { ok: false, reason: "TOO_FAST" };
  if (elapsed > MAX_FORM_AGE_MS) return { ok: false, reason: "FORM_EXPIRED" };
  return { ok: true };
}
