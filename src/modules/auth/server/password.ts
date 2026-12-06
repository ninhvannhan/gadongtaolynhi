/**
 * Băm mật khẩu argon2id (tham số tối thiểu OWASP: m=19 MiB, t=2, p=1), chuỗi PHC chuẩn
 * `$argon2id$v=19$m=…,t=…,p=…$salt$hash` – hai cách tính dưới đây cho kết quả như nhau:
 *  - Node.js (máy chủ, script, test): @node-rs/argon2 (bản native, nhanh).
 *  - Cloudflare Workers (D-051): @noble/hashes (JS thuần – Workers không nạp được module native).
 */
import { argon2id } from "@noble/hashes/argon2.js";
import { randomBytes } from "@noble/hashes/utils.js";

const OPTIONS = { memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const;
const SALT_BYTES = 16;
const HASH_BYTES = 32;

/** Đang chạy trên Cloudflare Workers (workerd đặt navigator.userAgent cố định). */
export const isWorkersRuntime = () =>
  typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

// Tên module qua biến để bundler của Workers không cố gói bản native.
const NATIVE_MODULE = "@node-rs/argon2";
type NativeArgon2 = typeof import("@node-rs/argon2");
const loadNative = () => import(/* webpackIgnore: true */ NATIVE_MODULE) as Promise<NativeArgon2>;

const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/=+$/, "");
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export function encodePhc(salt: Uint8Array, hash: Uint8Array, m: number, t: number, p: number) {
  return `$argon2id$v=19$m=${m},t=${t},p=${p}$${b64(salt)}$${b64(hash)}`;
}

export function hashPasswordPortable(password: string, salt = randomBytes(SALT_BYTES)): string {
  const { memoryCost: m, timeCost: t, parallelism: p } = OPTIONS;
  const hash = argon2id(password, salt, { m, t, p, dkLen: HASH_BYTES });
  return encodePhc(salt, hash, m, t, p);
}

/** Kiểm tra chuỗi PHC argon2id bằng JS thuần; sai định dạng → false. So sánh thời gian hằng. */
export function verifyPasswordPortable(phc: string, password: string): boolean {
  const m = /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/.exec(phc);
  if (!m) return false;
  const [, memS, timeS, parS, saltS = "", hashS = ""] = m;
  const [mem, time, par] = [Number(memS), Number(timeS), Number(parS)];
  // Chặn tham số bất thường (chuỗi hash hỏng/độc) làm treo tiến trình.
  if (mem > 65_536 || time > 10 || par > 4) return false;
  const expected = unb64(hashS);
  const actual = argon2id(password, unb64(saltS), { m: mem, t: time, p: par, dkLen: expected.length });
  let diff = actual.length ^ expected.length;
  for (let i = 0; i < expected.length; i++) diff |= (actual[i] ?? 0) ^ (expected[i] ?? 0);
  return diff === 0;
}

export async function hashPassword(password: string): Promise<string> {
  if (isWorkersRuntime()) return hashPasswordPortable(password);
  return (await loadNative()).hash(password, OPTIONS);
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    if (isWorkersRuntime()) return verifyPasswordPortable(passwordHash, password);
    return await (await loadNative()).verify(passwordHash, password);
  } catch {
    return false;
  }
}

let dummy: Promise<string> | undefined;
/** Dùng khi email không tồn tại – thời gian phản hồi tương đương, không lộ email nào có tài khoản. */
export async function verifyAgainstDummy(password: string): Promise<false> {
  dummy ??= hashPassword("dummy-password-for-timing-equalization");
  await verifyPassword(await dummy, password);
  return false;
}
