import { hash as nativeHash, verify as nativeVerify } from "@node-rs/argon2";
import { describe, expect, it } from "vitest";
import { hashPassword, hashPasswordPortable, verifyPassword, verifyPasswordPortable } from "./password";

// Bản JS thuần (dùng trên Cloudflare Workers – D-051) phải tương thích 2 chiều với bản native.
describe("argon2id: bản native ↔ bản JS thuần", () => {
  it("hash từ bản native kiểm tra được bằng bản JS thuần", async () => {
    const phc = await hashPassword("Mat-khau-dai-123");
    expect(phc).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(verifyPasswordPortable(phc, "Mat-khau-dai-123")).toBe(true);
    expect(verifyPasswordPortable(phc, "sai-mat-khau")).toBe(false);
  });

  it("hash từ bản JS thuần kiểm tra được bằng bản native", async () => {
    const phc = hashPasswordPortable("Mat-khau-dai-123");
    expect(await nativeVerify(phc, "Mat-khau-dai-123")).toBe(true);
    expect(await verifyPassword(phc, "Mat-khau-dai-123")).toBe(true);
    expect(await verifyPassword(phc, "khac")).toBe(false);
  });

  it("cùng salt → cùng chuỗi PHC với bản native", async () => {
    const salt = new Uint8Array(16).fill(9);
    const native = await nativeHash("abc12345", {
      memoryCost: 19_456,
      timeCost: 2,
      parallelism: 1,
      salt,
    });
    expect(hashPasswordPortable("abc12345", salt)).toBe(native);
  });

  it("chuỗi hỏng hoặc tham số bất thường → false, không ném lỗi", () => {
    expect(verifyPasswordPortable("khong-phai-hash", "x")).toBe(false);
    expect(verifyPasswordPortable("$argon2id$v=19$m=999999999,t=2,p=1$AAAA$AAAA", "x")).toBe(false);
  });
});
