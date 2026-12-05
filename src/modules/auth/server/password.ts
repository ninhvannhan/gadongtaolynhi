/**
 * Băm mật khẩu argon2id (@node-rs/argon2, tham số tối thiểu OWASP: m=19 MiB, t=2, p=1).
 */
import { hash, verify } from "@node-rs/argon2";

const OPTIONS = { memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const;

export function hashPassword(password: string): Promise<string> {
  return hash(password, OPTIONS);
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password);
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
