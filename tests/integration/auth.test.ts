import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hitRateLimit } from "@/lib/rate-limit";
import { login } from "@/modules/auth/server/login";
import { hashPassword } from "@/modules/auth/server/password";
import { createSession, revokeAllSessions, validateSession } from "@/modules/auth/server/session";
import { changePassword, createFirstOwner } from "@/modules/auth/server/users";
import { startTestDb, type TestDb } from "./test-db";

let t: TestDb;
beforeAll(async () => {
  t = await startTestDb();
}, 60_000);
afterAll(async () => t?.stop());

const PW = "Mat-khau-rat-dai-2026";
const at = (min: number) => new Date(Date.UTC(2026, 11, 5, 3, min));
const ctx = (now: Date, ipHash = "ip-a") => ({ now, ipHash, userAgent: "vitest", salt: "test-salt-123456" });

describe("rate limit (Postgres)", () => {
  it("đếm trong cửa sổ, chặn khi vượt, mở lại khi hết cửa sổ", async () => {
    const rule = { limit: 2, windowSec: 60 };
    const t0 = new Date("2026-12-05T00:00:00Z");
    expect((await hitRateLimit(t.db, "k1", rule, t0)).ok).toBe(true);
    expect((await hitRateLimit(t.db, "k1", rule, new Date(t0.getTime() + 1000))).ok).toBe(true);
    const third = await hitRateLimit(t.db, "k1", rule, new Date(t0.getTime() + 2000));
    expect(third).toEqual({ ok: false, count: 3, retryAfterSec: 58 });
    expect((await hitRateLimit(t.db, "k1", rule, new Date(t0.getTime() + 61_000))).ok).toBe(true);
    expect((await hitRateLimit(t.db, "k2", rule, t0)).ok).toBe(true);
  });
});

describe("tạo OWNER đầu tiên", () => {
  it("kiểm tra chính sách mật khẩu, chỉ tạo được 1 lần", async () => {
    await expect(
      createFirstOwner(t.db, { email: "chu@vd.vn", name: "Chủ", password: "ngan" }),
    ).rejects.toThrow(/ít nhất 12/);
    const owner = await createFirstOwner(t.db, { email: " Chu@VD.vn ", name: "Chủ cơ sở", password: PW });
    expect(owner.email).toBe("chu@vd.vn");
    const u = await t.db.user.findUniqueOrThrow({ where: { id: owner.id } });
    expect(u.passwordHash).toMatch(/^\$argon2id\$/);
    expect(u.passwordHash).not.toContain(PW);
    await expect(createFirstOwner(t.db, { email: "khac@vd.vn", name: "Khác", password: PW })).rejects.toThrow(
      /Đã có tài khoản OWNER/,
    );
  });
});

describe("đăng nhập", () => {
  it("sai email / sai mật khẩu → cùng một thông báo chung", async () => {
    const a = await login(t.db, { email: "khong-co@vd.vn", password: PW }, ctx(at(0)));
    const b = await login(t.db, { email: "chu@vd.vn", password: "sai-mat-khau-123" }, ctx(at(0), "ip-b"));
    expect(a).toEqual({ ok: false, error: "INVALID_CREDENTIALS" });
    expect(b).toEqual({ ok: false, error: "INVALID_CREDENTIALS" });
  });

  it("đúng → phiên mới, DB chỉ lưu hash token; đăng xuất mọi nơi vô hiệu phiên", async () => {
    const r = await login(t.db, { email: "CHU@vd.vn", password: PW }, ctx(at(1), "ip-c"));
    if (!r.ok) throw new Error(r.error);
    expect(r.user.role).toBe("OWNER");
    expect(await t.db.session.findUnique({ where: { id: r.token } })).toBeNull();
    const v = await validateSession(t.db, r.token, at(2));
    expect(v?.user.email).toBe("chu@vd.vn");
    await revokeAllSessions(t.db, r.user.id);
    expect(await validateSession(t.db, r.token, at(3))).toBeNull();
  });

  it("rate limit 5 lần / 15 phút theo IP + email", async () => {
    let last;
    for (let i = 0; i < 6; i++) {
      last = await login(t.db, { email: "chu@vd.vn", password: "sai-mat-khau-123" }, ctx(at(10), "ip-rl"));
    }
    expect(last).toMatchObject({ ok: false, error: "RATE_LIMITED" });
  });

  it("10 lần sai (từ nhiều IP) → khóa 15 phút, kể cả mật khẩu đúng", async () => {
    const email = "nv@vd.vn";
    await t.db.user.create({
      data: { email, name: "Nhân viên", role: "STAFF", passwordHash: await hashPassword(PW) },
    });
    let r;
    for (let i = 0; i < 10; i++) {
      r = await login(t.db, { email, password: "sai-mat-khau-123" }, ctx(at(20), `ip-${i}`));
    }
    expect(r).toMatchObject({ ok: false, error: "LOCKED" });
    expect(await login(t.db, { email, password: PW }, ctx(at(21), "ip-x"))).toMatchObject({
      error: "LOCKED",
    });
    expect((await login(t.db, { email, password: PW }, ctx(at(36), "ip-y"))).ok).toBe(true);
    const logs = await t.db.auditLog.findMany({ where: { action: "auth.locked" } });
    expect(logs).toHaveLength(1);
  });

  it("tài khoản bị vô hiệu → không đăng nhập; phiên cũ mất hiệu lực", async () => {
    const u = await t.db.user.findUniqueOrThrow({ where: { email: "nv@vd.vn" } });
    const s = await createSession(t.db, u.id, { ipHash: null, userAgent: null, now: at(40) });
    await t.db.user.update({ where: { id: u.id }, data: { isActive: false } });
    expect(await validateSession(t.db, s.token, at(41))).toBeNull();
    expect(await login(t.db, { email: "nv@vd.vn", password: PW }, ctx(at(42), "ip-z"))).toMatchObject({
      error: "INVALID_CREDENTIALS",
    });
  });
});

describe("phiên đăng nhập", () => {
  it("hết hạn trượt 7 ngày, tối đa 30 ngày", async () => {
    const owner = await t.db.user.findFirstOrThrow({ where: { role: "OWNER" } });
    const start = new Date("2026-12-01T00:00:00Z");
    const day = (d: number) => new Date(start.getTime() + d * 86_400_000);
    const s = await createSession(t.db, owner.id, { ipHash: null, userAgent: null, now: start });
    for (const d of [6, 12, 18, 24]) expect(await validateSession(t.db, s.token, day(d))).not.toBeNull();
    expect(await validateSession(t.db, s.token, day(30.01))).toBeNull();

    const idle = await createSession(t.db, owner.id, { ipHash: null, userAgent: null, now: start });
    expect(await validateSession(t.db, idle.token, day(7.01))).toBeNull();
  });

  it("đổi mật khẩu: kiểm tra mật khẩu cũ, đăng xuất thiết bị khác, giữ phiên hiện tại", async () => {
    const owner = await t.db.user.findFirstOrThrow({ where: { role: "OWNER" } });
    const now = new Date();
    const current = await createSession(t.db, owner.id, { ipHash: null, userAgent: null, now });
    const other = await createSession(t.db, owner.id, { ipHash: null, userAgent: null, now });
    const cur = (await validateSession(t.db, current.token))!;
    await expect(
      changePassword(
        t.db,
        { id: owner.id, sessionId: cur.sessionId },
        { current: "sai", next: "Mat-khau-moi-2027" },
      ),
    ).rejects.toThrow(/hiện tại không đúng/);
    await changePassword(
      t.db,
      { id: owner.id, sessionId: cur.sessionId },
      { current: PW, next: "Mat-khau-moi-2027" },
    );
    expect(await validateSession(t.db, current.token)).not.toBeNull();
    expect(await validateSession(t.db, other.token)).toBeNull();
  });
});
