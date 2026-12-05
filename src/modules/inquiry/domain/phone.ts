/**
 * Chuẩn hóa số di động Việt Nam về dạng 0xxxxxxxxx.
 * Chấp nhận: khoảng trắng, dấu chấm, gạch nối, ngoặc; tiền tố +84 / 84 / 0084.
 */
const MOBILE_RE = /^0(3|5|7|8|9)\d{8}$/;

export function normalizeVnPhone(input: string): string | null {
  let s = input.replace(/[\s.\-()]/g, "");
  if (s.startsWith("+84")) s = "0" + s.slice(3);
  else if (s.startsWith("0084")) s = "0" + s.slice(4);
  else if (s.startsWith("84") && s.length === 11) s = "0" + s.slice(2);
  return MOBILE_RE.test(s) ? s : null;
}

/** Che số khi ghi log: 0912345678 → 091****678 */
export function maskPhone(phone: string): string {
  if (phone.length < 7) return "***";
  return phone.slice(0, 3) + "*".repeat(phone.length - 6) + phone.slice(-3);
}
