/**
 * Service Admin Phase 5: phân quyền, quy tắc chỉ-OWNER (BR-C04), redirect, người dùng, vận chuyển,
 * báo cáo, tạo yêu cầu thủ công, xuất CSV.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Actor } from "@/modules/admin/common";
import type { Role } from "@/modules/auth/domain/permissions";
import { createUser, resetUserPassword, updateUser } from "@/modules/auth/server/user-admin";
import {
  saveRedirect,
  updateLandingSection,
  updatePage,
  updateSiteSettings,
} from "@/modules/content/server/admin";
import { createManualInquiry } from "@/modules/inquiry/server/admin";
import { csvCell, exportInquiriesCsv } from "@/modules/inquiry/server/export";
import { updateProduct } from "@/modules/product/server/admin";
import { createVariant, deleteVariant, updateVariant } from "@/modules/product/server/variants";
import { getReportSummary } from "@/modules/report/server";
import { saveShippingRule } from "@/modules/shipping/server";
import { startTestDb, type TestDb } from "./test-db";

let t: TestDb;
const A = {} as Record<Role, Actor>;
const STRONG = "mat-khau-tam-rat-dai-2026";

beforeAll(async () => {
  t = await startTestDb();
  for (const role of ["OWNER", "ADMIN", "STAFF", "EDITOR"] as const) {
    const u = await t.db.user.create({
      data: { email: `${role.toLowerCase()}@vd.vn`, name: role, role, passwordHash: "x" },
    });
    A[role] = { id: u.id, role };
  }
}, 60_000);
afterAll(async () => t?.stop());

async function productInput(code: "GA_U_MUOI" | "GA_BIEU_SONG" | "CHAN_GA_TUOI" = "GA_U_MUOI") {
  const p = await t.db.product.findUniqueOrThrow({ where: { code } });
  return {
    id: p.id,
    name: p.name,
    shortDescription: p.shortDescription,
    description: p.description,
    specification: p.specification,
    storageInfo: p.storageInfo,
    storageInfoConfirmed: p.storageInfoConfirmed,
    shippingInfo: p.shippingInfo,
    minQuantity: p.minQuantity,
    maxQuantity: p.maxQuantity,
    sortOrder: p.sortOrder,
    priceUnit: p.priceUnit,
    priceNote: p.priceNote,
    isPublished: p.isPublished,
  };
}

describe("sản phẩm", () => {
  it("EDITOR sửa mô tả được nhưng không sửa giá", async () => {
    const base = await productInput();
    await expect(updateProduct(t.db, A.EDITOR, { ...base, description: "Mô tả mới" })).resolves.toMatchObject(
      {
        changed: ["description"],
      },
    );
    await expect(
      updateProduct(t.db, A.EDITOR, { ...base, description: "Mô tả mới", priceUnit: "kg" }),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it("STAFF không sửa được sản phẩm", async () => {
    await expect(updateProduct(t.db, A.STAFF, await productInput())).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it("không xuất bản khi chưa có loại đang bán", async () => {
    const base = await productInput();
    await expect(updateProduct(t.db, A.ADMIN, { ...base, isPublished: true })).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      details: { fields: { isPublished: expect.any(String) } },
    });
  });

  it("chỉ OWNER xác nhận bảo quản; người khác sửa nội dung → bỏ xác nhận", async () => {
    let base = await productInput();
    // ADMIN nhập bảo quản kèm "đã xác nhận" → lưu nội dung nhưng KHÔNG xác nhận
    await updateProduct(t.db, A.ADMIN, { ...base, storageInfo: "Giữ lạnh", storageInfoConfirmed: true });
    base = await productInput();
    expect(base.storageInfoConfirmed).toBe(false);
    // ADMIN chỉ bật xác nhận (không sửa nội dung) → bị từ chối
    await expect(updateProduct(t.db, A.ADMIN, { ...base, storageInfoConfirmed: true })).rejects.toMatchObject(
      {
        code: "FORBIDDEN",
      },
    );
    await updateProduct(t.db, A.OWNER, { ...base, storageInfoConfirmed: true });
    base = await productInput();
    expect(base.storageInfoConfirmed).toBe(true);
    await updateProduct(t.db, A.EDITOR, { ...base, storageInfo: "Giữ lạnh 0–4°C" });
    expect((await productInput()).storageInfoConfirmed).toBe(false);
  });
});

describe("loại & giá (D-047)", () => {
  const v = (name: string, price: string, extra: Partial<{ isActive: boolean; sortOrder: number }> = {}) => ({
    name,
    specification: null,
    price,
    sortOrder: 0,
    isActive: true,
    ...extra,
  });
  const product = () => t.db.product.findUniqueOrThrow({ where: { code: "CHAN_GA_TUOI" } });

  it("chỉ OWNER/ADMIN thêm loại; giá sản phẩm = giá thấp nhất loại đang bán", async () => {
    const p = await product();
    await expect(
      createVariant(t.db, A.EDITOR, { productId: p.id, ...v("Size 4 cái/kg", "1000000") }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    const a = await createVariant(t.db, A.OWNER, { productId: p.id, ...v("Size 4 cái/kg", "1.000.000") });
    await createVariant(t.db, A.ADMIN, { productId: p.id, ...v("Size 2 cái/kg", "1300000") });
    expect((await product()).price).toBe(1_000_000n);
    // Ẩn loại rẻ nhất → giá "từ" chuyển sang loại còn lại
    await updateVariant(t.db, A.ADMIN, { id: a.id, ...v("Size 4 cái/kg", "1000000", { isActive: false }) });
    expect((await product()).price).toBe(1_300_000n);
    await updateVariant(t.db, A.ADMIN, { id: a.id, ...v("Size 4 cái/kg", "1000000") });
    expect((await product()).price).toBe(1_000_000n);
  });

  it("trùng tên loại / thiếu giá → lỗi theo ô", async () => {
    const p = await product();
    await expect(
      createVariant(t.db, A.ADMIN, { productId: p.id, ...v("Size 2 cái/kg", "999") }),
    ).rejects.toMatchObject({ code: "CONFLICT", details: { fields: { name: expect.any(String) } } });
    await expect(
      createVariant(t.db, A.ADMIN, { productId: p.id, ...v("Loại mới", "") }),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      details: { fields: { price: "Vui lòng nhập giá." } },
    });
  });

  it("sản phẩm đang hiển thị phải còn ít nhất một loại đang bán", async () => {
    const p = await product();
    await updateProduct(t.db, A.ADMIN, { ...(await productInput("CHAN_GA_TUOI")), isPublished: true });
    const vs = await t.db.productVariant.findMany({ where: { productId: p.id } });
    await updateVariant(t.db, A.ADMIN, {
      id: vs[0]!.id,
      ...v(vs[0]!.name, vs[0]!.price.toString(), { isActive: false }),
    });
    await expect(
      updateVariant(t.db, A.ADMIN, {
        id: vs[1]!.id,
        ...v(vs[1]!.name, vs[1]!.price.toString(), { isActive: false }),
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(deleteVariant(t.db, A.ADMIN, { id: vs[1]!.id })).rejects.toMatchObject({ code: "CONFLICT" });
    // Bỏ hiển thị rồi mới xóa hết được
    await updateProduct(t.db, A.ADMIN, { ...(await productInput("CHAN_GA_TUOI")), isPublished: false });
    await deleteVariant(t.db, A.ADMIN, { id: vs[0]!.id });
    await deleteVariant(t.db, A.ADMIN, { id: vs[1]!.id });
    expect((await product()).price).toBeNull();
  });
});

describe("nội dung trang chủ", () => {
  async function about() {
    const s = await t.db.landingSection.findUniqueOrThrow({ where: { key: "about" } });
    return { s, content: JSON.parse(JSON.stringify(s.content)) as Record<string, unknown> };
  }
  const input = (s: { title: string | null; isVisible: boolean; sortOrder: number }, content: unknown) => ({
    key: "about",
    title: s.title,
    isVisible: s.isVisible,
    sortOrder: s.sortOrder,
    content,
  });

  it("người không phải OWNER không bật được xác nhận nguồn gốc", async () => {
    const { s, content } = await about();
    const next = { ...content, origin: { title: "Nguồn gốc", body: "Nội dung", confirmed: true } };
    await expect(updateLandingSection(t.db, A.EDITOR, input(s, next))).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await updateLandingSection(t.db, A.OWNER, input(s, next));
    expect((await about()).content.origin).toMatchObject({ confirmed: true });
  });

  it("EDITOR sửa khối nguồn gốc đã xác nhận → tự bỏ xác nhận", async () => {
    const { s, content } = await about();
    const origin = content.origin as Record<string, unknown>;
    await updateLandingSection(
      t.db,
      A.EDITOR,
      input(s, { ...content, origin: { ...origin, body: "Sửa lại" } }),
    );
    expect((await about()).content.origin).toMatchObject({ body: "Sửa lại", confirmed: false });
  });

  it("nội dung sai cấu trúc bị từ chối", async () => {
    const { s, content } = await about();
    await expect(
      updateLandingSection(t.db, A.EDITOR, input(s, { ...content, points: [{ title: "", body: "x" }] })),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});

describe("trang cần chủ xác nhận", () => {
  it("ADMIN không xác nhận được; sửa nội dung đã xác nhận → bỏ xác nhận", async () => {
    const p = await t.db.page.findUniqueOrThrow({ where: { slug: "nguon-goc-ga-dong-tao" } });
    const base = { id: p.id, title: p.title, body: "Nội dung nguồn gốc", status: "PUBLISHED" as const };
    await expect(updatePage(t.db, A.ADMIN, { ...base, ownerConfirm: true })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    const r1 = await updatePage(t.db, A.OWNER, { ...base, ownerConfirm: true });
    expect(r1.needsOwner).toBe(false);
    const r2 = await updatePage(t.db, A.ADMIN, { ...base, body: "Sửa nội dung" });
    expect(r2.needsOwner).toBe(true);
    expect((await t.db.page.findUniqueOrThrow({ where: { id: p.id } })).ownerConfirmedAt).toBeNull();
  });

  it("không xuất bản trang rỗng", async () => {
    const p = await t.db.page.findUniqueOrThrow({ where: { slug: "gioi-thieu" } });
    await expect(
      updatePage(t.db, A.EDITOR, { id: p.id, title: p.title, body: "  ", status: "PUBLISHED" }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});

describe("chuyển hướng", () => {
  const r = (fromPath: string, toPath: string) => ({ fromPath, toPath, statusCode: 301, isActive: true });

  it("EDITOR không có quyền", async () => {
    await expect(saveRedirect(t.db, A.EDITOR, r("/cu", "/moi"))).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
  it("chặn trang chủ, /admin, /api", async () => {
    for (const from of ["/", "/admin/x", "/api/health"]) {
      await expect(saveRedirect(t.db, A.ADMIN, r(from, "/moi"))).rejects.toMatchObject({
        code: "VALIDATION_ERROR",
      });
    }
  });
  it("chặn chuỗi, vòng lặp và trùng nguồn", async () => {
    await saveRedirect(t.db, A.ADMIN, r("/a", "/b"));
    await expect(saveRedirect(t.db, A.ADMIN, r("/c", "/a"))).rejects.toMatchObject({
      details: { fields: { toPath: expect.stringContaining("/b") } },
    });
    await expect(saveRedirect(t.db, A.ADMIN, r("/a", "/d"))).rejects.toMatchObject({
      details: { fields: { fromPath: expect.any(String) } },
    });
    await expect(saveRedirect(t.db, A.ADMIN, r("/x", "/x"))).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });
});

describe("cài đặt", () => {
  const input = (values: Record<string, string>, confirmed: Record<string, boolean> = {}) => ({
    values,
    social: {},
    confirmed,
  });

  it("kiểm tra định dạng theo trường", async () => {
    await expect(
      updateSiteSettings(t.db, A.ADMIN, input({ hotline: "abc", gtm_id: "UA-1" })),
    ).rejects.toMatchObject({
      details: { fields: { hotline: expect.any(String), gtm_id: expect.any(String) } },
    });
  });
  it("EDITOR không sửa cài đặt", async () => {
    await expect(updateSiteSettings(t.db, A.EDITOR, input({}))).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
  it("ADMIN không xác nhận; sửa giá trị đã xác nhận → bỏ xác nhận", async () => {
    await expect(
      updateSiteSettings(t.db, A.ADMIN, input({ hotline: "0912345678" }, { hotline: true })),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await updateSiteSettings(t.db, A.OWNER, input({ hotline: "0912345678" }, { hotline: true }));
    expect((await t.db.siteSetting.findUniqueOrThrow({ where: { key: "hotline" } })).isConfirmed).toBe(true);
    await updateSiteSettings(t.db, A.ADMIN, input({ hotline: "0987654321" }));
    expect((await t.db.siteSetting.findUniqueOrThrow({ where: { key: "hotline" } })).isConfirmed).toBe(false);
  });
});

describe("người dùng", () => {
  it("ADMIN không tạo được OWNER; mật khẩu yếu bị từ chối", async () => {
    await expect(
      createUser(t.db, A.ADMIN, { email: "o2@vd.vn", name: "Chủ 2", role: "OWNER", password: STRONG }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      createUser(t.db, A.ADMIN, { email: "s2@vd.vn", name: "NV 2", role: "STAFF", password: "ngan" }),
    ).rejects.toMatchObject({ details: { fields: { password: expect.any(String) } } });
    const { id } = await createUser(t.db, A.ADMIN, {
      email: "S3@vd.vn",
      name: "NV 3",
      role: "STAFF",
      password: STRONG,
    });
    const u = await t.db.user.findUniqueOrThrow({ where: { id } });
    expect(u).toMatchObject({ email: "s3@vd.vn", mustChangePassword: true });
  });

  it("không tự khóa mình; giữ ít nhất một OWNER", async () => {
    await expect(
      updateUser(t.db, A.ADMIN, { id: A.ADMIN.id, name: "ADMIN", role: "ADMIN", isActive: false }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(
      updateUser(t.db, A.ADMIN, { id: A.OWNER.id, name: "OWNER", role: "OWNER", isActive: false }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      updateUser(t.db, A.OWNER, { id: A.OWNER.id, name: "OWNER", role: "ADMIN", isActive: true }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("đặt lại mật khẩu: bắt đổi mật khẩu, không tự đặt cho mình", async () => {
    await resetUserPassword(t.db, A.OWNER, { id: A.STAFF.id, password: STRONG });
    expect((await t.db.user.findUniqueOrThrow({ where: { id: A.STAFF.id } })).mustChangePassword).toBe(true);
    await expect(
      resetUserPassword(t.db, A.OWNER, { id: A.OWNER.id, password: STRONG }),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });
});

describe("vùng giao hàng", () => {
  it("STAFF không sửa; lưu rồi xóa bằng chuỗi rỗng", async () => {
    const rule = { provinceCode: "01", shippingCategory: "LIVE_CHICKEN" as const, note: null };
    await expect(saveShippingRule(t.db, A.STAFF, { ...rule, support: "SUPPORTED" })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await saveShippingRule(t.db, A.ADMIN, { ...rule, support: "CONTACT", note: "Gọi trước" });
    expect(await t.db.shippingRule.count({ where: { provinceCode: "01" } })).toBe(1);
    await saveShippingRule(t.db, A.ADMIN, { ...rule, support: "" });
    expect(await t.db.shippingRule.count({ where: { provinceCode: "01" } })).toBe(0);
  });
});

describe("tạo yêu cầu thủ công, báo cáo, xuất CSV", () => {
  const manual = {
    customerName: "Lê Văn Thử",
    phone: "0911222333",
    items: [{ productCode: "GA_BIEU_SONG" as const, quantity: 1, serviceType: "BUTCHER" as const }],
    provinceCode: "01",
    districtCode: "001",
    address: "Số 2 phố Thử",
    note: '=HYPERLINK("x")',
    source: "PHONE" as const,
  };

  it("STAFF tạo được (sản phẩm chưa xuất bản vẫn nhận), EDITOR thì không", async () => {
    await expect(createManualInquiry(t.db, A.EDITOR, manual)).rejects.toMatchObject({ code: "FORBIDDEN" });
    const { code } = await createManualInquiry(t.db, A.STAFF, manual);
    const inq = await t.db.inquiry.findUniqueOrThrow({
      where: { inquiryCode: code },
      include: { items: true },
    });
    expect(inq.source).toBe("PHONE");
    expect(inq.items[0]).toMatchObject({ serviceType: "BUTCHER", serviceFee: 0n });
  });

  it("đơn thủ công nhiều dòng: gà biếu chia sống/làm thịt hộ + chân gà (D-047)", async () => {
    const { code } = await createManualInquiry(t.db, A.STAFF, {
      ...manual,
      source: "ZALO_CHAT",
      items: [
        { productCode: "GA_BIEU_SONG", quantity: 1, serviceType: "LIVE" },
        { productCode: "GA_BIEU_SONG", quantity: 2, serviceType: "BUTCHER" },
        { productCode: "CHAN_GA_U_MUOI", quantity: 3 },
      ],
    });
    const inq = await t.db.inquiry.findUniqueOrThrow({
      where: { inquiryCode: code },
      include: { items: true },
    });
    expect(inq.items.map((i) => [i.productCode, i.serviceType, i.quantity]).sort()).toEqual(
      [
        ["CHAN_GA_U_MUOI", null, 3],
        ["GA_BIEU_SONG", "BUTCHER", 2],
        ["GA_BIEU_SONG", "LIVE", 1],
      ].sort(),
    );
  });

  it("Gà biếu sống phải chọn hình thức nhận – không tự chọn thay", async () => {
    await expect(
      createManualInquiry(t.db, A.STAFF, {
        ...manual,
        items: [{ productCode: "GA_BIEU_SONG", quantity: 1 }],
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("báo cáo: STAFF xem bản cơ bản, EDITOR không xem", async () => {
    const range = { from: new Date(Date.now() - 86_400_000), to: new Date(Date.now() + 60_000) };
    const basic = await getReportSummary(t.db, A.STAFF, range);
    expect(basic.full).toBe(false);
    expect(basic.total).toBeGreaterThan(0);
    expect(basic).not.toHaveProperty("bySource");
    const full = await getReportSummary(t.db, A.OWNER, range);
    expect(full.full && full.bySource.some((s) => s.source === "PHONE")).toBe(true);
    await expect(getReportSummary(t.db, A.EDITOR, range)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("đơn thủ công theo loại → CSV có cột Loại + thành tiền, báo cáo tách theo loại (D-047)", async () => {
    const p = await t.db.product.findUniqueOrThrow({ where: { code: "GA_U_MUOI" } });
    const vip = await createVariant(t.db, A.OWNER, {
      productId: p.id,
      name: "Loại VIP",
      specification: null,
      price: "2500000",
      sortOrder: 1,
      isActive: true,
    });
    // Sản phẩm đã có loại → đơn thủ công cũng phải chọn loại
    await expect(
      createManualInquiry(t.db, A.STAFF, { ...manual, items: [{ productCode: "GA_U_MUOI", quantity: 2 }] }),
    ).rejects.toMatchObject({ details: { fields: { "items.0.variantId": "Vui lòng chọn loại." } } });
    await createManualInquiry(t.db, A.STAFF, {
      ...manual,
      source: "ZALO_CHAT",
      items: [{ productCode: "GA_U_MUOI", variantId: vip.id, quantity: 2 }],
    });

    const csv = (await exportInquiriesCsv(t.db, A.ADMIN, { source: "ZALO_CHAT" }, new Date())).csv;
    const [header, ...lines] = csv.replace(/^﻿/, "").split("\r\n");
    expect(header).toContain("Sản phẩm,Loại,Số lượng");
    expect(
      lines.some((l) => l.includes("Loại VIP,2,") && l.includes(",2500000,") && l.includes(",5000000,")),
    ).toBe(true);

    const range = { from: new Date(Date.now() - 86_400_000), to: new Date(Date.now() + 60_000) };
    const full = await getReportSummary(t.db, A.OWNER, range);
    expect(full.full && full.byProduct).toContainEqual({
      productCode: "GA_U_MUOI",
      variantName: "Loại VIP",
      serviceType: null,
      inquiries: 1,
      quantity: 2,
    });
  });

  it("CSV: chỉ người có quyền; chống CSV injection; ghi audit không chứa dữ liệu khách", async () => {
    await expect(exportInquiriesCsv(t.db, A.STAFF, {}, new Date())).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    const r = await exportInquiriesCsv(t.db, A.ADMIN, { source: "PHONE" }, new Date());
    expect(r.csv.charCodeAt(0)).toBe(0xfeff);
    expect(r.csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(r.count).toBe(1);
    const log = await t.db.auditLog.findFirstOrThrow({ where: { action: "inquiry.export" } });
    expect(JSON.stringify(log.after)).not.toContain("0911222333");
  });

  it("csvCell", () => {
    expect(csvCell("+84")).toBe("'+84");
    expect(csvCell("-1")).toBe("'-1");
    expect(csvCell("@x")).toBe("'@x");
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
    expect(csvCell(null)).toBe("");
    expect(csvCell(12)).toBe("12");
  });
});
