/**
 * Mã yêu cầu: GDT-YYMMDD-XXXX (ngày theo giờ Việt Nam + 4 ký tự Crockford base32).
 * Không lộ số lượng đơn. Trùng mã (rất hiếm) → service sinh lại.
 */
export const CROCKFORD_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export const INQUIRY_CODE_RE = /^GDT-\d{6}-[0-9A-HJKMNP-TV-Z]{4,6}$/;

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "2-digit",
  month: "2-digit",
  day: "2-digit",
});

export function vnDateStamp(date: Date): string {
  const parts = Object.fromEntries(dateFormatter.formatToParts(date).map((p) => [p.type, p.value]));
  return `${parts.year}${parts.month}${parts.day}`;
}

export function generateInquiryCode(
  date: Date = new Date(),
  randomBytes: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n)),
  length = 4,
): string {
  const bytes = randomBytes(length);
  let suffix = "";
  for (let i = 0; i < length; i++) suffix += CROCKFORD_ALPHABET[(bytes[i] ?? 0) % 32];
  return `GDT-${vnDateStamp(date)}-${suffix}`;
}

export function isInquiryCode(value: string): boolean {
  return INQUIRY_CODE_RE.test(value);
}
