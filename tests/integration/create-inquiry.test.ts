import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  createInquiry,
  findIdempotentReplay,
  type CreateInquiryContext,
} from "@/modules/inquiry/server/create-inquiry";
import { createInquiryInputSchema, type CreateInquiryInput } from "@/modules/inquiry/schemas";
import { dispatchPendingNotifications } from "@/modules/notification/server/outbox";
import { publishAllProducts, startTestDb, type TestDb } from "./test-db";

let t: TestDb;
beforeAll(async () => {
  t = await startTestDb();
}, 60_000);
afterAll(async () => t?.stop());

const NOW = new Date("2026-12-05T03:00:00Z");
const ctx = (over: Partial<CreateInquiryContext> = {}): CreateInquiryContext => ({
  now: NOW,
  ipHash: "iphash",
  userAgent: "vitest",
  siteHost: "gadongtao.test",
  siteUrl: "https://gadongtao.test",
  allowUnpublished: false,
  notifyChannels: [],
  ...over,
});

const input = (over: Partial<CreateInquiryInput> = {}) =>
  createInquiryInputSchema.parse({
    customerName: "Nguyễn Văn A",
    phone: "+84 912 345 678",
    items: [{ productCode: "GA_BIEU_SONG", quantity: 2, serviceType: "BUTCHER" }],
    provinceCode: "01",
    districtCode: "001",
    wardCode: "00004",
    address: "Số 1 ngõ 2 phố Thử",
    consent: true,
    tracking: { utmSource: "facebook", utmMedium: "cpc", landingPath: "/" },
    antiSpam: { hp: "", startedAt: NOW.getTime() - 10_000 },
    idempotencyKey: crypto.randomUUID(),
    ...over,
  });

describe("tạo yêu cầu – sản phẩm chưa xuất bản", () => {
  it("từ chối khi không ở chế độ xem trước (BR-P02)", async () => {
    const r = await createInquiry(t.db, input(), ctx());
    expect(r).toMatchObject({ ok: false, kind: "validation" });
    expect(r.ok === false && r.kind === "validation" && r.fields["items.0.productCode"]).toBeTruthy();
  });

  it("chế độ xem trước: nhận, giá snapshot NULL, có ghi chú hệ thống", async () => {
    const r = await createInquiry(t.db, input(), ctx({ allowUnpublished: true }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const inq = await t.db.inquiry.findUniqueOrThrow({
      where: { inquiryCode: r.inquiryCode },
      include: { items: true, notes: true },
    });
    expect(inq.items[0]?.unitPriceSnapshot).toBeNull();
    expect(inq.notes[0]?.body).toContain("chế độ xem trước");
  });
});

describe("tạo yêu cầu – sản phẩm đã xuất bản", () => {
  beforeEach(async () => publishAllProducts(t.db, 1_250_000n));

  it("làm thịt hộ: server tự gán phí 0, quy cách cố định, snapshot tên & giá, bước sơ chế WAITING", async () => {
    const r = await createInquiry(t.db, input(), ctx({ notifyChannels: ["TELEGRAM"] }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const inq = await t.db.inquiry.findUniqueOrThrow({
      where: { inquiryCode: r.inquiryCode },
      include: { items: { include: { processing: true } }, statusHistories: true, customer: true },
    });
    expect(inq).toMatchObject({
      status: "NEW",
      phone: "0912345678",
      source: "FACEBOOK_ADS",
      provinceName: "Thành phố Hà Nội",
      districtName: "Quận Ba Đình",
      wardName: "Phường Trúc Bạch",
    });
    const item = inq.items[0]!;
    expect(item).toMatchObject({
      productCode: "GA_BIEU_SONG",
      productNameSnapshot: "Gà Đông Tảo biếu (sống)",
      unitPriceSnapshot: 1_250_000n,
      serviceType: "BUTCHER",
      serviceFee: 0n,
      processingType: "CLEANED_RAW",
      packagingType: "VACUUM_SEALED_WHOLE",
      quantity: 2,
    });
    expect(item.processing?.stage).toBe("WAITING");
    expect(inq.statusHistories).toHaveLength(1);
    expect(inq.statusHistories[0]).toMatchObject({ fromStatus: null, toStatus: "NEW", changedBy: null });

    // Đổi giá sau khi gửi không ảnh hưởng snapshot
    await t.db.product.update({ where: { code: "GA_BIEU_SONG" }, data: { price: 2_000_000n } });
    const again = await t.db.inquiryItem.findUniqueOrThrow({ where: { id: item.id } });
    expect(again.unitPriceSnapshot).toBe(1_250_000n);

    // Outbox không chứa dữ liệu cá nhân
    const outbox = await t.db.notificationOutbox.findMany();
    const payload = JSON.stringify(outbox.map((o) => o.payload));
    expect(payload).toContain(r.inquiryCode);
    expect(payload).not.toMatch(/0912345678|Nguyễn Văn A|ngõ 2/);
  });

  it("nhận sống: không có quy cách, không có bước sơ chế", async () => {
    const r = await createInquiry(
      t.db,
      input({ items: [{ productCode: "GA_BIEU_SONG", quantity: 1, serviceType: "LIVE" }] }),
      ctx(),
    );
    if (!r.ok) throw new Error("expected ok");
    const item = await t.db.inquiryItem.findFirstOrThrow({
      where: { inquiry: { inquiryCode: r.inquiryCode } },
      include: { processing: true },
    });
    expect(item).toMatchObject({ serviceType: "LIVE", processingType: null, packagingType: null });
    expect(item.processing).toBeNull();
  });

  it("số lượng ngoài giới hạn sản phẩm → lỗi tại ô số lượng", async () => {
    await t.db.product.update({ where: { code: "CHAN_GA_TUOI" }, data: { minQuantity: 2, maxQuantity: 5 } });
    const r = await createInquiry(
      t.db,
      input({ items: [{ productCode: "CHAN_GA_TUOI", quantity: 9 }] }),
      ctx(),
    );
    expect(r).toEqual({
      ok: false,
      kind: "validation",
      fields: { "items.0.quantity": "Số lượng từ 2 đến 5." },
    });
  });

  it("nhiều sản phẩm một lần: gà biếu chia sống + làm thịt hộ, kèm chân gà (D-047)", async () => {
    await t.db.product.update({ where: { code: "CHAN_GA_TUOI" }, data: { minQuantity: 1, maxQuantity: 50 } });
    const r = await createInquiry(
      t.db,
      input({
        items: [
          { productCode: "GA_BIEU_SONG", quantity: 2, serviceType: "LIVE" },
          { productCode: "GA_BIEU_SONG", quantity: 3, serviceType: "BUTCHER" },
          { productCode: "CHAN_GA_TUOI", quantity: 4 },
        ],
      }),
      ctx(),
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const inq = await t.db.inquiry.findUniqueOrThrow({
      where: { inquiryCode: r.inquiryCode },
      include: { items: { include: { processing: true } } },
    });
    expect(inq.items).toHaveLength(3);
    const live = inq.items.find((i) => i.serviceType === "LIVE")!;
    const butcher = inq.items.find((i) => i.serviceType === "BUTCHER")!;
    const chan = inq.items.find((i) => i.productCode === "CHAN_GA_TUOI")!;
    expect(live).toMatchObject({ quantity: 2, processingType: null });
    expect(live.processing).toBeNull();
    expect(butcher).toMatchObject({ quantity: 3, serviceFee: 0n, processingType: "CLEANED_RAW" });
    expect(butcher.processing?.stage).toBe("WAITING");
    expect(chan).toMatchObject({ quantity: 4, serviceType: null });
    expect(chan.productNameSnapshot).toBeTruthy();
  });

  it("giới hạn số lượng tính theo tổng của sản phẩm khi chia nhiều dòng", async () => {
    await t.db.product.update({ where: { code: "GA_BIEU_SONG" }, data: { minQuantity: 1, maxQuantity: 4 } });
    const r = await createInquiry(
      t.db,
      input({
        items: [
          { productCode: "GA_BIEU_SONG", quantity: 3, serviceType: "LIVE" },
          { productCode: "GA_BIEU_SONG", quantity: 2, serviceType: "BUTCHER" },
        ],
      }),
      ctx(),
    );
    expect(r).toEqual({
      ok: false,
      kind: "validation",
      fields: { "items.0.quantity": "Tổng số lượng từ 1 đến 4." },
    });
    await t.db.product.update({ where: { code: "GA_BIEU_SONG" }, data: { minQuantity: 1, maxQuantity: 50 } });
  });

  it("phường/xã không thuộc quận/huyện → lỗi", async () => {
    const r = await createInquiry(
      t.db,
      input({ provinceCode: "33", districtCode: "326", wardCode: "00004" }),
      ctx(),
    );
    expect(r).toMatchObject({ ok: false, fields: { wardCode: expect.any(String) } });
  });

  it("quận/huyện không thuộc tỉnh → lỗi (D-050)", async () => {
    const r = await createInquiry(
      t.db,
      input({ provinceCode: "33", districtCode: "001", wardCode: null }),
      ctx(),
    );
    expect(r).toMatchObject({ ok: false, fields: { districtCode: expect.any(String) } });
  });

  it("chụp lại tên quận/huyện, phường/xã vào yêu cầu (D-050)", async () => {
    const r = await createInquiry(t.db, input({ idempotencyKey: crypto.randomUUID() }), ctx());
    if (!r.ok) throw new Error(JSON.stringify(r));
    const inq = await t.db.inquiry.findUniqueOrThrow({ where: { inquiryCode: r.inquiryCode } });
    expect(inq).toMatchObject({
      districtCode: "001",
      districtName: "Quận Ba Đình",
      wardName: "Phường Trúc Bạch",
    });
  });

  it("idempotency: cùng khóa + cùng SĐT trả lại mã cũ; khác SĐT → conflict", async () => {
    const data = input();
    const first = await createInquiry(t.db, data, ctx());
    if (!first.ok) throw new Error("expected ok");
    expect(await findIdempotentReplay(t.db, data.idempotencyKey, data.phone)).toEqual({
      inquiryCode: first.inquiryCode,
    });
    expect(await findIdempotentReplay(t.db, data.idempotencyKey, "0987654321")).toBe("conflict");
    // Gửi trùng đồng thời (lọt qua kiểm tra trước) → vẫn chỉ 1 bản ghi
    const second = await createInquiry(t.db, data, ctx());
    expect(second).toEqual({ ok: true, inquiryCode: first.inquiryCode, replayed: true });
    expect(await t.db.inquiry.count({ where: { idempotencyKey: data.idempotencyKey } })).toBe(1);
  });

  it("trùng mã yêu cầu → tự sinh mã khác", async () => {
    const codes = ["GDT-261205-AAAA", "GDT-261205-AAAA", "GDT-261205-BBBB"];
    const generateCode = () => codes.shift()!;
    const a = await createInquiry(t.db, input(), ctx({ generateCode }));
    const b = await createInquiry(t.db, input(), ctx({ generateCode }));
    expect(a).toMatchObject({ inquiryCode: "GDT-261205-AAAA" });
    expect(b).toMatchObject({ inquiryCode: "GDT-261205-BBBB" });
  });

  it("khách cũ: cập nhật số lần đặt", async () => {
    const before = await t.db.customer.findUniqueOrThrow({ where: { phone: "0912345678" } });
    await createInquiry(t.db, input(), ctx());
    const after = await t.db.customer.findUniqueOrThrow({ where: { phone: "0912345678" } });
    expect(after.inquiryCount).toBe(before.inquiryCount + 1);
  });
});

describe("gửi thông báo từ outbox", () => {
  it("gửi thành công → SENT; lỗi → thử lại có giãn cách; kênh chưa cấu hình → FAILED", async () => {
    await t.db.notificationOutbox.deleteMany();
    await publishAllProducts(t.db);
    await createInquiry(t.db, input(), ctx({ notifyChannels: ["TELEGRAM", "EMAIL"] }));
    const sent: string[] = [];
    const later = new Date(Date.now() + 1000);

    const r1 = await dispatchPendingNotifications(
      t.db,
      {
        TELEGRAM: async (m) => void sent.push(m.text),
        EMAIL: async () => {
          throw new Error("SMTP down");
        },
      },
      { now: later },
    );
    expect(r1).toEqual({ sent: 1, failed: 0, retried: 1 });
    expect(sent[0]).toContain("Làm thịt hộ");
    const email = await t.db.notificationOutbox.findFirstOrThrow({ where: { channel: "EMAIL" } });
    expect(email).toMatchObject({ status: "PENDING", attempts: 1, lastError: "SMTP down" });
    expect(email.nextAttemptAt.getTime()).toBeGreaterThan(later.getTime());

    // Chưa tới giờ thử lại → không gửi
    expect(await dispatchPendingNotifications(t.db, {}, { now: later })).toEqual({
      sent: 0,
      failed: 0,
      retried: 0,
    });

    // Tới giờ, kênh không còn cấu hình → FAILED
    const r3 = await dispatchPendingNotifications(t.db, {}, { now: new Date(later.getTime() + 10 * 60_000) });
    expect(r3.failed).toBe(1);
  });
});

describe("tạo yêu cầu – nhiều loại mỗi sản phẩm (D-047)", () => {
  let vip: string, loai1: string, size2: string, hidden: string;
  beforeAll(async () => {
    await publishAllProducts(t.db, 1_500_000n);
    const p = (code: "GA_BIEU_SONG" | "CHAN_GA_U_MUOI") =>
      t.db.product.findUniqueOrThrow({ where: { code } });
    const mk = async (
      code: "GA_BIEU_SONG" | "CHAN_GA_U_MUOI",
      name: string,
      price: bigint,
      isActive = true,
    ) =>
      (
        await t.db.productVariant.create({
          data: { productId: (await p(code)).id, name, price, isActive },
        })
      ).id;
    vip = await mk("GA_BIEU_SONG", "Loại VIP", 2_500_000n);
    loai1 = await mk("GA_BIEU_SONG", "Loại 1", 2_000_000n);
    hidden = await mk("GA_BIEU_SONG", "Loại cũ", 1_000_000n, false);
    size2 = await mk("CHAN_GA_U_MUOI", "Size 2 cái/kg", 1_300_000n);
  });

  it("chụp tên & giá theo loại; cùng sản phẩm nhiều loại, mỗi loại chia sống/làm thịt hộ", async () => {
    const r = await createInquiry(
      t.db,
      input({
        items: [
          { productCode: "GA_BIEU_SONG", variantId: vip, quantity: 1, serviceType: "BUTCHER" },
          { productCode: "GA_BIEU_SONG", variantId: vip, quantity: 1, serviceType: "LIVE" },
          { productCode: "GA_BIEU_SONG", variantId: loai1, quantity: 2, serviceType: "LIVE" },
          { productCode: "CHAN_GA_U_MUOI", variantId: size2, quantity: 3 },
        ],
      }),
      ctx({ notifyChannels: ["TELEGRAM"] }),
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const inq = await t.db.inquiry.findUniqueOrThrow({
      where: { inquiryCode: r.inquiryCode },
      include: { items: { include: { processing: true } } },
    });
    const rows = inq.items
      .map((i) => [i.variantNameSnapshot, i.unitPriceSnapshot, i.quantity, i.serviceType, !!i.processing])
      .sort((a, b) => String(a).localeCompare(String(b)));
    expect(rows).toEqual(
      [
        ["Loại VIP", 2_500_000n, 1, "BUTCHER", true],
        ["Loại VIP", 2_500_000n, 1, "LIVE", false],
        ["Loại 1", 2_000_000n, 2, "LIVE", false],
        ["Size 2 cái/kg", 1_300_000n, 3, null, false],
      ].sort((a, b) => String(a).localeCompare(String(b))),
    );
    // Đổi giá loại sau khi gửi không ảnh hưởng yêu cầu đã gửi
    await t.db.productVariant.update({ where: { id: vip }, data: { price: 3_000_000n } });
    const again = await t.db.inquiryItem.findFirstOrThrow({ where: { inquiryId: inq.id, variantId: vip } });
    expect(again.unitPriceSnapshot).toBe(2_500_000n);
    // Thông báo ghi tên loại, không có dữ liệu cá nhân
    const outbox = await t.db.notificationOutbox.findFirstOrThrow({
      where: { payload: { path: ["inquiryCode"], equals: r.inquiryCode } },
    });
    expect(JSON.stringify(outbox.payload)).toContain("Gà Đông Tảo biếu (sống) – Loại VIP");
  });

  it("sản phẩm có loại mà không chọn loại → lỗi ô loại", async () => {
    const r = await createInquiry(
      t.db,
      input({ items: [{ productCode: "CHAN_GA_U_MUOI", quantity: 1 }] }),
      ctx(),
    );
    expect(r).toMatchObject({ ok: false, fields: { "items.0.variantId": "Vui lòng chọn loại." } });
  });

  it("loại đã ẩn hoặc loại của sản phẩm khác → lỗi, không tạo yêu cầu", async () => {
    const before = await t.db.inquiry.count();
    const r = await createInquiry(
      t.db,
      input({
        items: [
          { productCode: "GA_BIEU_SONG", variantId: hidden, quantity: 1, serviceType: "LIVE" },
          { productCode: "CHAN_GA_U_MUOI", variantId: vip, quantity: 1 },
        ],
      }),
      ctx(),
    );
    expect(r).toMatchObject({
      ok: false,
      fields: {
        "items.0.variantId": "Loại “Loại cũ” vừa ngừng bán, vui lòng chọn loại khác.",
        "items.1.variantId": "Loại không thuộc sản phẩm này, vui lòng chọn lại.",
      },
    });
    expect(await t.db.inquiry.count()).toBe(before);
  });

  it("schema: cùng sản phẩm khác loại là hợp lệ; trùng (loại, hình thức nhận) → lặp", () => {
    const base = { productCode: "GA_BIEU_SONG" as const, quantity: 1, serviceType: "LIVE" as const };
    expect(() =>
      input({
        items: [
          { ...base, variantId: vip },
          { ...base, variantId: loai1 },
        ],
      }),
    ).not.toThrow();
    expect(() =>
      input({
        items: [
          { ...base, variantId: vip },
          { ...base, variantId: vip },
        ],
      }),
    ).toThrow(/lặp/);
  });
});
