/**
 * Báo cáo (api-specification.md §6). Đếm theo yêu cầu TẠO trong kỳ; "đã xác nhận" = từng đạt CONFIRMED
 * (ever_confirmed_at) để không phụ thuộc trạng thái hiện tại. Nguồn lấy từ dữ liệu lưu phía server.
 */
import type { PrismaClient } from "@/generated/prisma/client";
import { AppError } from "@/lib/errors";
import type { Actor } from "@/modules/admin/common";
import { can } from "@/modules/auth/domain/permissions";
import { PRODUCT_CODES } from "@/modules/product/domain/catalog";

export interface ReportRange {
  from: Date;
  to: Date;
}

export async function getReportSummary(db: PrismaClient, actor: Actor, range: ReportRange) {
  const full = can(actor.role, "report.view_full");
  if (!full && !can(actor.role, "report.view_basic")) {
    throw new AppError("FORBIDDEN", "Bạn không có quyền xem báo cáo.");
  }
  const where = { createdAt: { gte: range.from, lt: range.to } };
  const [total, byStatus, confirmed, newCount] = await Promise.all([
    db.inquiry.count({ where }),
    db.inquiry.groupBy({ by: ["status"], where, _count: { _all: true } }),
    db.inquiry.count({ where: { ...where, everConfirmedAt: { not: null } } }),
    db.inquiry.count({ where: { status: "NEW" } }),
  ]);
  const statusCount = (s: string) => byStatus.find((b) => b.status === s)?._count._all ?? 0;
  const basic = {
    total,
    newOpen: newCount,
    confirmed,
    completed: statusCount("COMPLETED"),
    cancelled: statusCount("CANCELLED"),
    conversionRate: total ? confirmed / total : 0,
    byStatus: byStatus.map((b) => ({ status: b.status, count: b._count._all })),
  };
  if (!full) return { ...basic, full: false as const };

  const [bySource, items, byCampaign] = await Promise.all([
    db.inquiry.groupBy({
      by: ["source"],
      where,
      _count: { _all: true },
      orderBy: { _count: { source: "desc" } },
    }),
    db.inquiryItem.groupBy({
      // Theo loại (D-047): tên loại chụp lại lúc gửi – đổi tên loại sau đó vẫn giữ tên cũ cho đơn cũ.
      by: ["productCode", "variantNameSnapshot", "serviceType"],
      where: { inquiry: where },
      _count: { _all: true },
      _sum: { quantity: true },
    }),
    db.inquiry.groupBy({
      by: ["utmSource", "utmCampaign"],
      where: { ...where, utmCampaign: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { utmCampaign: "desc" } },
      take: 20,
    }),
  ]);
  return {
    ...basic,
    full: true as const,
    bySource: bySource.map((s) => ({ source: s.source, count: s._count._all })),
    byProduct: items
      .map((i) => ({
        productCode: i.productCode,
        variantName: i.variantNameSnapshot,
        serviceType: i.serviceType,
        inquiries: i._count._all,
        quantity: i._sum.quantity ?? 0,
      }))
      .sort(
        (a, b) =>
          PRODUCT_CODES.indexOf(a.productCode) - PRODUCT_CODES.indexOf(b.productCode) ||
          b.quantity - a.quantity ||
          (a.variantName ?? "").localeCompare(b.variantName ?? "", "vi"),
      ),
    byCampaign: byCampaign.map((c) => ({
      source: c.utmSource,
      campaign: c.utmCampaign,
      count: c._count._all,
    })),
  };
}

export async function listAuditLogs(
  db: PrismaClient,
  actor: Actor,
  f: { action?: string; entityType?: string; page?: number },
) {
  if (!can(actor.role, "audit.view")) throw new AppError("FORBIDDEN", "Bạn không có quyền xem nhật ký.");
  const where = {
    ...(f.action ? { action: { startsWith: f.action } } : {}),
    ...(f.entityType ? { entityType: f.entityType } : {}),
  };
  const page = Math.max(1, f.page ?? 1);
  const [total, rows] = await Promise.all([
    db.auditLog.count({ where }),
    db.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * 50,
      take: 50,
      include: { actor: { select: { name: true, email: true } } },
    }),
  ]);
  return { total, page, pageSize: 50, rows };
}
