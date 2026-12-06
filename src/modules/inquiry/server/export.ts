/**
 * Xuất CSV danh sách yêu cầu (quyền inquiry.export). Có ghi audit vì file chứa dữ liệu cá nhân.
 * Chống CSV injection: ô bắt đầu bằng = + - @ (hoặc tab/CR) được thêm dấu ' phía trước.
 */
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { writeAudit } from "@/modules/audit/audit";
import { assertCan } from "@/modules/admin/common";
import type { Actor } from "@/modules/admin/common";
import { SERVICE_TYPE_SHORT_LABELS } from "../domain/butcher-service";
import { PROCESSING_STAGE_LABELS } from "../domain/processing";
import { INQUIRY_SOURCE_LABELS } from "../domain/source";
import { INQUIRY_STATUS_LABELS } from "../domain/status";
import { listInquiriesInputSchema, type ListInquiriesInput } from "./admin";

export const EXPORT_MAX_ROWS = 5000;

export function csvCell(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: unknown[][]): string {
  return "﻿" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

const fmtDate = (d: Date) =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
    dateStyle: "short",
    timeStyle: "short",
  }).format(d);

export async function exportInquiriesCsv(
  db: PrismaClient,
  actor: Actor,
  input: Omit<ListInquiriesInput, "page" | "pageSize">,
  now: Date,
): Promise<{ csv: string; count: number; truncated: boolean }> {
  assertCan(actor, "inquiry.export");
  const f = listInquiriesInputSchema.parse({ ...input, page: 1 });
  const where: Prisma.InquiryWhereInput = {
    status: f.status,
    source: f.source,
    assignedUserId: f.assignedUserId,
    createdAt: f.from || f.to ? { gte: f.from, lt: f.to } : undefined,
  };
  if (f.productCode || f.serviceType) {
    where.items = { some: { productCode: f.productCode, serviceType: f.serviceType } };
  }
  if (f.q) {
    const digits = f.q.replace(/\D/g, "");
    where.OR = [
      { inquiryCode: { contains: f.q.toUpperCase() } },
      { customerName: { contains: f.q, mode: "insensitive" } },
      ...(digits.length >= 4 ? [{ phone: { contains: digits } }] : []),
    ];
  }
  const rows = await db.inquiry.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: EXPORT_MAX_ROWS + 1,
    include: {
      items: { include: { processing: { select: { stage: true } } } },
      assignedUser: { select: { name: true } },
    },
  });
  const truncated = rows.length > EXPORT_MAX_ROWS;
  const data = rows.slice(0, EXPORT_MAX_ROWS);

  const out: unknown[][] = [
    [
      "Mã yêu cầu",
      "Ngày tạo",
      "Trạng thái",
      "Nguồn",
      "Khách hàng",
      "Số điện thoại",
      "Tỉnh/Thành",
      "Quận/Huyện",
      "Phường/Xã",
      "Địa chỉ",
      "Sản phẩm",
      "Loại",
      "Số lượng",
      "Hình thức nhận",
      "Bước sơ chế",
      "Đơn giá (snapshot)",
      "Đơn vị",
      "Thành tiền (tạm tính)",
      "Người xử lý",
      "Ghi chú khách",
    ],
  ];
  for (const r of data) {
    for (const it of r.items) {
      out.push([
        r.inquiryCode,
        fmtDate(r.createdAt),
        INQUIRY_STATUS_LABELS[r.status],
        INQUIRY_SOURCE_LABELS[r.source],
        r.customerName,
        r.phone,
        r.provinceName,
        r.districtName ?? "",
        r.wardName ?? "",
        r.address,
        it.productNameSnapshot,
        it.variantNameSnapshot ?? "",
        it.quantity,
        it.serviceType ? SERVICE_TYPE_SHORT_LABELS[it.serviceType] : "",
        it.processing ? PROCESSING_STAGE_LABELS[it.processing.stage] : "",
        it.unitPriceSnapshot?.toString() ?? "",
        it.priceUnitSnapshot ?? "",
        it.unitPriceSnapshot !== null ? (it.unitPriceSnapshot * BigInt(it.quantity)).toString() : "",
        r.assignedUser?.name ?? "",
        r.note ?? "",
      ]);
    }
  }

  // Audit: chỉ ghi bộ lọc và số dòng, không ghi dữ liệu khách.
  await writeAudit(db, {
    actorId: actor.id,
    action: "inquiry.export",
    entityType: "inquiry",
    after: { filter: { ...f, page: undefined, pageSize: undefined }, count: data.length, truncated },
    ipHash: actor.ipHash,
    at: now,
  });
  return { csv: toCsv(out), count: data.length, truncated };
}
