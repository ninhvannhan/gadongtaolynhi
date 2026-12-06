import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Role } from "@/modules/auth/domain/permissions";
import {
  addInquiryNote,
  assignInquiry,
  changeInquiryStatus,
  getInquiry,
  listInquiries,
  markDeliveryChecked,
  updateProcessingStage,
  type Actor,
} from "@/modules/inquiry/server/admin";
import { createInquiry } from "@/modules/inquiry/server/create-inquiry";
import { createInquiryInputSchema } from "@/modules/inquiry/schemas";
import { publishAllProducts, startTestDb, type TestDb } from "./test-db";

let t: TestDb;
const actors = {} as Record<Role, Actor>;

beforeAll(async () => {
  t = await startTestDb();
  await publishAllProducts(t.db);
  for (const role of ["OWNER", "ADMIN", "STAFF", "EDITOR"] as const) {
    const u = await t.db.user.create({
      data: { email: `${role.toLowerCase()}@vd.vn`, name: role, role, passwordHash: "x" },
    });
    actors[role] = { id: u.id, role };
  }
}, 60_000);
afterAll(async () => t?.stop());

async function newInquiry(serviceType: "LIVE" | "BUTCHER" | null, phone = "0912345678") {
  const now = new Date();
  const data = createInquiryInputSchema.parse({
    customerName: "Trần Thị B",
    phone,
    items: [
      serviceType
        ? { productCode: "GA_BIEU_SONG", quantity: 1, serviceType }
        : { productCode: "GA_U_MUOI", quantity: 2 },
    ],
    provinceCode: "01",
    districtCode: "001",
    address: "Số 9 phố Thử nghiệm",
    consent: true,
    antiSpam: { hp: "", startedAt: now.getTime() - 10_000 },
  });
  const r = await createInquiry(t.db, data, {
    now,
    ipHash: null,
    userAgent: null,
    siteHost: null,
    siteUrl: "https://x.test",
    allowUnpublished: false,
    notifyChannels: [],
  });
  if (!r.ok) throw new Error("tạo yêu cầu thất bại");
  return r.inquiryCode;
}

const go = (
  code: string,
  toStatus: Parameters<typeof changeInquiryStatus>[2]["toStatus"],
  actor = actors.STAFF,
) => changeInquiryStatus(t.db, actor, { code, toStatus });

describe("phân quyền", () => {
  it("EDITOR không xem/xử lý được yêu cầu", async () => {
    const code = await newInquiry("LIVE");
    await expect(listInquiries(t.db, actors.EDITOR)).rejects.toThrow(/không có quyền/);
    await expect(getInquiry(t.db, actors.EDITOR, code)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(go(code, "CONTACTING", actors.EDITOR)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("STAFF chỉ tự nhận yêu cầu chưa có người; ADMIN gán cho người khác", async () => {
    const code = await newInquiry("LIVE");
    await expect(assignInquiry(t.db, actors.STAFF, { code, userId: actors.ADMIN.id })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await assignInquiry(t.db, actors.STAFF, { code, userId: actors.STAFF.id });
    await assignInquiry(t.db, actors.ADMIN, { code, userId: actors.OWNER.id });
    await expect(assignInquiry(t.db, actors.STAFF, { code, userId: actors.STAFF.id })).rejects.toMatchObject({
      code: "CONFLICT",
    });
    await expect(assignInquiry(t.db, actors.ADMIN, { code, userId: actors.EDITOR.id })).rejects.toMatchObject(
      {
        code: "VALIDATION_ERROR",
      },
    );
  });
});

describe("vòng đời yêu cầu làm thịt hộ", () => {
  it("NEW → … → COMPLETED, đúng điều kiện từng bước, ghi lịch sử + audit", async () => {
    const code = await newInquiry("BUTCHER");
    await go(code, "CONTACTING");
    await expect(go(code, "CONFIRMED")).rejects.toMatchObject({
      code: "INVALID_TRANSITION",
      details: { reason: "DELIVERY_NOT_CHECKED" },
    });
    await markDeliveryChecked(t.db, actors.STAFF, { code, note: "Giao được trong ngày" });
    await go(code, "CONFIRMED");
    await go(code, "PREPARING");
    await expect(go(code, "PACKING")).rejects.toMatchObject({
      details: { reason: "BUTCHER_REQUIRES_PROCESSING" },
    });

    const detail = await getInquiry(t.db, actors.STAFF, code);
    const itemId = detail.items[0]!.id;
    // Chưa ở PROCESSING → không cập nhật sơ chế
    await expect(
      updateProcessingStage(t.db, actors.STAFF, { code, itemId, toStage: "BUTCHERING" }),
    ).rejects.toMatchObject({ code: "INVALID_TRANSITION" });
    await go(code, "PROCESSING");
    // Không được nhảy bước
    await expect(
      updateProcessingStage(t.db, actors.STAFF, { code, itemId, toStage: "CLEANED" }),
    ).rejects.toMatchObject({ code: "INVALID_TRANSITION" });
    for (const stage of ["BUTCHERING", "CLEANED", "WAITING_VACUUM"] as const) {
      await updateProcessingStage(t.db, actors.STAFF, { code, itemId, toStage: stage });
    }
    await expect(go(code, "PACKING")).rejects.toMatchObject({
      details: { reason: "PROCESSING_NOT_FINISHED" },
    });
    await updateProcessingStage(t.db, actors.STAFF, { code, itemId, toStage: "VACUUM_SEALED" });
    await go(code, "PACKING");
    await go(code, "SHIPPING");
    await go(code, "COMPLETED");
    await expect(go(code, "CANCELLED")).rejects.toMatchObject({ details: { reason: "TERMINAL_STATUS" } });

    const done = await getInquiry(t.db, actors.STAFF, code);
    expect(done.status).toBe("COMPLETED");
    expect(done.everConfirmedAt).not.toBeNull();
    expect(done.statusHistories.map((h) => h.toStatus)).toEqual([
      "NEW",
      "CONTACTING",
      "CONFIRMED",
      "PREPARING",
      "PROCESSING",
      "PACKING",
      "SHIPPING",
      "COMPLETED",
    ]);
    const proc = done.items[0]!.processing!;
    expect(proc.stage).toBe("VACUUM_SEALED");
    expect((proc.history as unknown[]).length).toBe(5);
    expect(done.notes.some((n) => n.body.includes("Giao được trong ngày"))).toBe(true);
    expect(done.nextStatuses).toEqual([]);
    const audits = await t.db.auditLog.count({
      where: { entityId: done.id, action: "inquiry.change_status" },
    });
    expect(audits).toBe(7);
  });

  it("nhận sống / sản phẩm khác: không qua bước làm thịt", async () => {
    const code = await newInquiry(null, "0987654321");
    await go(code, "CONTACTING");
    await markDeliveryChecked(t.db, actors.STAFF, { code });
    await go(code, "CONFIRMED");
    await go(code, "PREPARING");
    await expect(go(code, "PROCESSING")).rejects.toMatchObject({
      details: { reason: "PROCESSING_REQUIRES_BUTCHER" },
    });
    await go(code, "PACKING");
  });
});

describe("hủy, xung đột, ghi chú, tìm kiếm", () => {
  it("hủy bắt buộc có lý do", async () => {
    const code = await newInquiry("LIVE");
    await expect(go(code, "CANCELLED")).rejects.toMatchObject({
      details: { reason: "CANCEL_REASON_REQUIRED" },
    });
    await changeInquiryStatus(t.db, actors.STAFF, {
      code,
      toStatus: "CANCELLED",
      cancelReason: "Khách đổi ý",
    });
    const d = await getInquiry(t.db, actors.STAFF, code);
    expect(d.cancelledReason).toBe("Khách đổi ý");
  });

  it("trạng thái đã bị người khác đổi → CONFLICT", async () => {
    const code = await newInquiry("LIVE");
    await go(code, "CONTACTING", actors.ADMIN);
    await expect(
      changeInquiryStatus(t.db, actors.STAFF, { code, toStatus: "CONTACTING", expectedStatus: "NEW" }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("thao tác đồng thời trên cùng yêu cầu chỉ 1 cái thành công", async () => {
    const code = await newInquiry("LIVE");
    const results = await Promise.allSettled([go(code, "CONTACTING"), go(code, "CONTACTING", actors.ADMIN)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  });

  it("ghi chú & tìm theo mã / SĐT / tên, lọc theo sản phẩm", async () => {
    const code = await newInquiry("BUTCHER", "0901112233");
    await addInquiryNote(t.db, actors.STAFF, { code, body: "Khách hẹn gọi lại 17h" });
    await expect(addInquiryNote(t.db, actors.STAFF, { code, body: "  " })).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    expect((await listInquiries(t.db, actors.STAFF, { q: code })).rows.map((r) => r.inquiryCode)).toEqual([
      code,
    ]);
    expect((await listInquiries(t.db, actors.STAFF, { q: "090 111 2233" })).total).toBe(1);
    expect((await listInquiries(t.db, actors.STAFF, { q: "trần thị" })).total).toBeGreaterThan(1);
    const butcher = await listInquiries(t.db, actors.STAFF, { serviceType: "BUTCHER", pageSize: 50 });
    expect(butcher.rows.every((r) => r.items.some((i) => i.serviceType === "BUTCHER"))).toBe(true);
    await expect(listInquiries(t.db, actors.STAFF, { pageSize: 500 })).rejects.toThrow();
  });
});
