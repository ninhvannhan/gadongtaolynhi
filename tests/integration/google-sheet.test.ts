import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createInquiry, type CreateInquiryContext } from "@/modules/inquiry/server/create-inquiry";
import { createInquiryInputSchema } from "@/modules/inquiry/schemas";
import { SHEET_HEADER, googleSheetSender } from "@/modules/notification/server/google-sheet";
import { dispatchPendingNotifications } from "@/modules/notification/server/outbox";
import { publishAllProducts, startTestDb, type TestDb } from "./test-db";

// Kênh Google Trang tính (D-052): dòng có đủ thông tin khách, outbox không chứa dữ liệu khách.
let t: TestDb;
beforeAll(async () => {
  t = await startTestDb();
  await publishAllProducts(t.db);
}, 60_000);
afterAll(async () => t?.stop());

const NOW = new Date("2026-12-05T03:00:00Z");
const ctx: CreateInquiryContext = {
  now: NOW,
  ipHash: "iphash",
  userAgent: "vitest",
  siteHost: "gadongtao.test",
  siteUrl: "https://gadongtao.test",
  allowUnpublished: false,
  notifyChannels: ["GOOGLE_SHEET"],
};
const input = () =>
  createInquiryInputSchema.parse({
    customerName: "Nguyễn Văn A",
    phone: "0912345678",
    items: [
      { productCode: "GA_BIEU_SONG", quantity: 2, serviceType: "BUTCHER" },
      { productCode: "CHAN_GA_TUOI", quantity: 1 },
    ],
    provinceCode: "01",
    districtCode: "001",
    wardCode: "00004",
    address: "Số 1 ngõ 2 phố Thử",
    note: '=HYPERLINK("x")',
    consent: true,
    antiSpam: { hp: "", startedAt: NOW.getTime() - 10_000 },
    idempotencyKey: crypto.randomUUID(),
  });

const URL_ = "https://script.google.com/macros/s/TEST/exec";
const SECRET = "test-secret-0123456789";

function fakeFetch(respond: () => Response) {
  const calls: { url: string; body: { secret: string; header: string[]; row: (string | number)[] } }[] = [];
  const impl = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), body: JSON.parse(String(init?.body)) });
    return respond();
  }) as typeof fetch;
  return { calls, impl };
}
const json = (o: unknown) =>
  new Response(JSON.stringify(o), { headers: { "Content-Type": "application/json" } });

describe("Google Trang tính (D-052)", () => {
  it("gửi 1 dòng đủ thông tin khách; outbox chỉ giữ mã yêu cầu", async () => {
    await t.db.notificationOutbox.deleteMany();
    const r = await createInquiry(t.db, input(), ctx);
    if (!r.ok) throw new Error("tạo yêu cầu lỗi");

    const outbox = await t.db.notificationOutbox.findFirstOrThrow({ where: { channel: "GOOGLE_SHEET" } });
    const raw = JSON.stringify(outbox.payload);
    expect(raw).not.toContain("0912345678");
    expect(raw).not.toContain("Nguyễn Văn A");

    const f = fakeFetch(() => json({ ok: true }));
    const res = await dispatchPendingNotifications(
      t.db,
      { GOOGLE_SHEET: googleSheetSender(t.db, URL_, SECRET, f.impl) },
      { now: new Date(Date.now() + 1000) },
    );
    expect(res).toEqual({ sent: 1, failed: 0, retried: 0 });
    expect(f.calls).toHaveLength(1);
    const { url, body } = f.calls[0]!;
    expect(url).toBe(URL_);
    expect(body.secret).toBe(SECRET);
    expect(body.header).toEqual([...SHEET_HEADER]);
    const row = Object.fromEntries(SHEET_HEADER.map((h, i) => [h, body.row[i]]));
    expect(row).toMatchObject({
      "Mã yêu cầu": r.inquiryCode,
      "Thời gian": "2026-12-05 10:00",
      "Khách hàng": "Nguyễn Văn A",
      "Số điện thoại": "0912345678",
      "Địa chỉ": "Số 1 ngõ 2 phố Thử",
      "Phường/Xã": "Phường Trúc Bạch",
      "Quận/Huyện": "Quận Ba Đình",
      "Ghi chú khách": '=HYPERLINK("x")',
      "Xem trong Admin": `https://gadongtao.test/admin/yeu-cau/${r.inquiryCode}`,
    });
    expect(String(row["Sản phẩm"])).toMatch(/× 2.*\(Làm thịt hộ\)\n.*× 1/);
    expect(typeof row["Tạm tính (đ)"]).toBe("number");
  });

  it("Apps Script trả trang HTML / sai khóa → thử lại sau, không lộ dữ liệu khách trong lỗi", async () => {
    await t.db.notificationOutbox.deleteMany();
    const r = await createInquiry(t.db, input(), ctx);
    if (!r.ok) throw new Error("tạo yêu cầu lỗi");

    const html = fakeFetch(
      () => new Response("<html>Sign in</html>", { headers: { "Content-Type": "text/html" } }),
    );
    const r1 = await dispatchPendingNotifications(
      t.db,
      { GOOGLE_SHEET: googleSheetSender(t.db, URL_, SECRET, html.impl) },
      { now: new Date(Date.now() + 1000) },
    );
    expect(r1.retried).toBe(1);
    const row1 = await t.db.notificationOutbox.findFirstOrThrow({ where: { channel: "GOOGLE_SHEET" } });
    expect(row1.lastError).toContain("Bất kỳ ai");
    expect(row1.lastError).not.toContain("0912345678");

    const bad = fakeFetch(() => json({ ok: false, error: "unauthorized" }));
    await dispatchPendingNotifications(
      t.db,
      { GOOGLE_SHEET: googleSheetSender(t.db, URL_, SECRET, bad.impl) },
      { now: new Date(Date.now() + 10 * 60_000) },
    );
    const row2 = await t.db.notificationOutbox.findFirstOrThrow({ where: { channel: "GOOGLE_SHEET" } });
    expect(row2.lastError).toContain("GOOGLE_SHEETS_SECRET");
  });
});
