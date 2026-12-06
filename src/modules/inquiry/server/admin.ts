/**
 * Nghiệp vụ xử lý yêu cầu phía Admin (api-specification.md §4). Giao diện + Server Action ở Phase 5
 * chỉ gọi các hàm này. Mỗi hàm tự kiểm tra quyền, chạy trong transaction có khóa dòng (FOR UPDATE)
 * để 2 nhân viên thao tác cùng lúc không ghi đè nhau, và ghi lịch sử + audit log.
 */
import { z } from "zod";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { AppError } from "@/lib/errors";
import { writeAudit } from "@/modules/audit/audit";
import { type Actor, assertCan, zodFields } from "@/modules/admin/common";
import { can } from "@/modules/auth/domain/permissions";
import { PRODUCT_CODES } from "@/modules/product/domain/catalog";
import {
  canAdvanceProcessing,
  isProcessingFinished,
  PROCESSING_STAGE_LABELS,
  PROCESSING_STAGES,
  type ProcessingStage,
} from "../domain/processing";
import { SERVICE_TYPES } from "../domain/service-rules";
import { INQUIRY_SOURCES } from "../domain/source";
import { createInquiryInputSchema } from "../schemas";
import { createInquiry } from "./create-inquiry";
import {
  allowedNextStatuses,
  checkTransition,
  INQUIRY_STATUS_LABELS,
  INQUIRY_STATUSES,
  type TransitionContext,
  type TransitionError,
} from "../domain/status";

export type { Actor };

const TRANSITION_MESSAGES: Record<TransitionError, string> = {
  TERMINAL_STATUS: "Yêu cầu đã kết thúc, không thể đổi trạng thái.",
  INVALID_TRANSITION: "Không thể chuyển sang trạng thái này từ trạng thái hiện tại.",
  DELIVERY_NOT_CHECKED: "Cần xác nhận khả năng giao hàng trước khi chuyển sang “Khách đã xác nhận”.",
  PROCESSING_REQUIRES_BUTCHER: "Yêu cầu không có dòng làm thịt hộ nên không qua bước sơ chế.",
  BUTCHER_REQUIRES_PROCESSING:
    "Yêu cầu có dòng làm thịt hộ – cần chuyển sang “Đang làm thịt” trước khi đóng gói.",
  PROCESSING_NOT_FINISHED: "Các dòng làm thịt hộ chưa hút chân không xong.",
  CANCEL_REASON_REQUIRED: "Vui lòng nhập lý do hủy.",
};

type Tx = Prisma.TransactionClient;

/** Khóa dòng inquiry trong transaction – thao tác đồng thời trên cùng yêu cầu chạy tuần tự. */
async function lockInquiry(tx: Tx, code: string) {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM inquiries WHERE inquiry_code = ${code} FOR UPDATE`;
  const id = rows[0]?.id;
  if (!id) throw new AppError("NOT_FOUND", "Không tìm thấy yêu cầu.");
  return tx.inquiry.findUniqueOrThrow({
    where: { id },
    include: { items: { include: { processing: true } } },
  });
}

type LockedInquiry = Awaited<ReturnType<typeof lockInquiry>>;

function transitionContext(inq: LockedInquiry): TransitionContext {
  const butcher = inq.items.filter((i) => i.serviceType === "BUTCHER");
  return {
    hasButcherItem: butcher.length > 0,
    allButcherItemsSealed: butcher.every((i) => i.processing && isProcessingFinished(i.processing.stage)),
    deliveryChecked: inq.deliveryChecked,
  };
}

// ---------------------------------------------------------------- Danh sách

export const listInquiriesInputSchema = z.object({
  status: z.enum(INQUIRY_STATUSES).optional(),
  productCode: z.enum(PRODUCT_CODES).optional(),
  serviceType: z.enum(SERVICE_TYPES).optional(),
  source: z.enum(INQUIRY_SOURCES).optional(),
  assignedUserId: z.uuid().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  q: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
export type ListInquiriesInput = z.input<typeof listInquiriesInputSchema>;

export async function listInquiries(db: PrismaClient, actor: Actor, input: ListInquiriesInput = {}) {
  assertCan(actor, "inquiry.view");
  const f = listInquiriesInputSchema.parse(input);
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
  const [total, rows] = await Promise.all([
    db.inquiry.count({ where }),
    db.inquiry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (f.page - 1) * f.pageSize,
      take: f.pageSize,
      select: {
        inquiryCode: true,
        customerName: true,
        phone: true,
        provinceName: true,
        status: true,
        source: true,
        createdAt: true,
        assignedUser: { select: { id: true, name: true } },
        items: {
          select: {
            productCode: true,
            productNameSnapshot: true,
            variantNameSnapshot: true,
            quantity: true,
            serviceType: true,
          },
        },
      },
    }),
  ]);
  return { total, page: f.page, pageSize: f.pageSize, rows };
}

// ---------------------------------------------------------------- Chi tiết

export async function getInquiry(db: PrismaClient, actor: Actor, code: string) {
  assertCan(actor, "inquiry.view");
  const inq = await db.inquiry.findUnique({
    where: { inquiryCode: code },
    include: {
      items: { include: { processing: true } },
      statusHistories: { orderBy: { createdAt: "asc" }, include: { actor: { select: { name: true } } } },
      notes: { orderBy: { createdAt: "asc" }, include: { author: { select: { name: true } } } },
      assignedUser: { select: { id: true, name: true } },
      deliveryChecker: { select: { name: true } },
    },
  });
  if (!inq) throw new AppError("NOT_FOUND", "Không tìm thấy yêu cầu.");
  const ctx = transitionContext(inq);
  return { ...inq, nextStatuses: allowedNextStatuses(inq.status, ctx) };
}

// ---------------------------------------------------------------- Đổi trạng thái

export const changeStatusInputSchema = z.object({
  code: z.string().min(1),
  toStatus: z.enum(INQUIRY_STATUSES),
  /** Trạng thái người dùng đang thấy – lệch (người khác vừa đổi) → CONFLICT, tránh thao tác nhầm. */
  expectedStatus: z.enum(INQUIRY_STATUSES).optional(),
  note: z.string().trim().max(1000).optional(),
  cancelReason: z.string().trim().max(500).optional(),
});

export async function changeInquiryStatus(
  db: PrismaClient,
  actor: Actor,
  input: z.input<typeof changeStatusInputSchema>,
  now = new Date(),
) {
  assertCan(actor, "inquiry.process");
  const data = changeStatusInputSchema.parse(input);
  return db.$transaction(async (tx) => {
    const inq = await lockInquiry(tx, data.code);
    if (data.expectedStatus && data.expectedStatus !== inq.status) {
      throw new AppError(
        "CONFLICT",
        `Yêu cầu vừa được chuyển sang “${INQUIRY_STATUS_LABELS[inq.status]}”. Vui lòng tải lại.`,
      );
    }
    const check = checkTransition(inq.status, data.toStatus, {
      ...transitionContext(inq),
      cancelReason: data.cancelReason,
    });
    if (!check.ok) {
      throw new AppError("INVALID_TRANSITION", TRANSITION_MESSAGES[check.error], { reason: check.error });
    }
    const updated = await tx.inquiry.update({
      where: { id: inq.id },
      data: {
        status: data.toStatus,
        ...(data.toStatus === "CONFIRMED" && !inq.everConfirmedAt ? { everConfirmedAt: now } : {}),
        ...(data.toStatus === "CANCELLED" ? { cancelledReason: data.cancelReason } : {}),
      },
    });
    const note = data.toStatus === "CANCELLED" ? data.cancelReason : data.note;
    await tx.inquiryStatusHistory.create({
      data: {
        inquiryId: inq.id,
        fromStatus: inq.status,
        toStatus: data.toStatus,
        note: note || null,
        changedBy: actor.id,
        createdAt: now,
      },
    });
    await writeAudit(tx, {
      actorId: actor.id,
      action: "inquiry.change_status",
      entityType: "inquiry",
      entityId: inq.id,
      before: { status: inq.status },
      after: { status: data.toStatus, note: note || undefined },
      ipHash: actor.ipHash,
      at: now,
    });
    return { code: updated.inquiryCode, status: updated.status };
  });
}

// ---------------------------------------------------------------- Xác nhận khả năng giao

export async function markDeliveryChecked(
  db: PrismaClient,
  actor: Actor,
  input: { code: string; note?: string },
  now = new Date(),
) {
  assertCan(actor, "inquiry.process");
  const note = input.note?.trim().slice(0, 1000);
  return db.$transaction(async (tx) => {
    const inq = await lockInquiry(tx, input.code);
    if (inq.status !== "NEW" && inq.status !== "CONTACTING") {
      throw new AppError(
        "INVALID_TRANSITION",
        "Chỉ xác nhận khả năng giao khi yêu cầu đang Mới nhận / Đang liên hệ.",
      );
    }
    if (inq.deliveryChecked) return { code: inq.inquiryCode, deliveryChecked: true };
    await tx.inquiry.update({
      where: { id: inq.id },
      data: { deliveryChecked: true, deliveryCheckedBy: actor.id, deliveryCheckedAt: now },
    });
    if (note) {
      await tx.inquiryNote.create({
        data: { inquiryId: inq.id, authorId: actor.id, body: `[Khả năng giao] ${note}`, createdAt: now },
      });
    }
    await writeAudit(tx, {
      actorId: actor.id,
      action: "inquiry.delivery_checked",
      entityType: "inquiry",
      entityId: inq.id,
      after: { deliveryChecked: true },
      ipHash: actor.ipHash,
      at: now,
    });
    return { code: inq.inquiryCode, deliveryChecked: true };
  });
}

// ---------------------------------------------------------------- Sơ chế

/**
 * Tiến đúng 1 bước sơ chế cho dòng làm thịt hộ. Chỉ khi yêu cầu đang ở “Đang làm thịt” (PROCESSING)
 * – D-033, cần chủ xác nhận.
 */
export async function updateProcessingStage(
  db: PrismaClient,
  actor: Actor,
  input: { code: string; itemId: string; toStage: ProcessingStage },
  now = new Date(),
) {
  assertCan(actor, "inquiry.process");
  if (!PROCESSING_STAGES.includes(input.toStage))
    throw new AppError("BAD_REQUEST", "Bước sơ chế không hợp lệ.");
  return db.$transaction(async (tx) => {
    const inq = await lockInquiry(tx, input.code);
    const item = inq.items.find((i) => i.id === input.itemId);
    if (!item?.processing) throw new AppError("NOT_FOUND", "Dòng này không có dịch vụ làm thịt hộ.");
    if (inq.status !== "PROCESSING") {
      throw new AppError(
        "INVALID_TRANSITION",
        "Chỉ cập nhật sơ chế khi yêu cầu đang ở trạng thái “Đang làm thịt”.",
      );
    }
    const from = item.processing.stage;
    if (!canAdvanceProcessing(from, input.toStage)) {
      throw new AppError(
        "INVALID_TRANSITION",
        `Chỉ được chuyển tiếp 1 bước: “${PROCESSING_STAGE_LABELS[from]}” → bước kế tiếp.`,
      );
    }
    const history = Array.isArray(item.processing.history) ? item.processing.history : [];
    await tx.inquiryProcessing.update({
      where: { id: item.processing.id },
      data: {
        stage: input.toStage,
        updatedBy: actor.id,
        history: [...history, { stage: input.toStage, at: now.toISOString(), by: actor.id }],
      },
    });
    await writeAudit(tx, {
      actorId: actor.id,
      action: "inquiry.processing_stage",
      entityType: "inquiry_item",
      entityId: item.id,
      before: { stage: from },
      after: { stage: input.toStage },
      ipHash: actor.ipHash,
      at: now,
    });
    return { itemId: item.id, stage: input.toStage };
  });
}

// ---------------------------------------------------------------- Ghi chú & gán người xử lý

export async function addInquiryNote(
  db: PrismaClient,
  actor: Actor,
  input: { code: string; body: string },
  now = new Date(),
) {
  assertCan(actor, "inquiry.process");
  const body = input.body.trim();
  if (!body)
    throw new AppError("VALIDATION_ERROR", "Ghi chú trống.", { fields: { body: "Vui lòng nhập ghi chú." } });
  if (body.length > 2000) {
    throw new AppError("VALIDATION_ERROR", "Ghi chú quá dài.", { fields: { body: "Tối đa 2000 ký tự." } });
  }
  const inq = await db.inquiry.findUnique({ where: { inquiryCode: input.code }, select: { id: true } });
  if (!inq) throw new AppError("NOT_FOUND", "Không tìm thấy yêu cầu.");
  return db.inquiryNote.create({
    data: { inquiryId: inq.id, authorId: actor.id, body, createdAt: now },
    select: { id: true, body: true, createdAt: true },
  });
}

/** ADMIN+ gán bất kỳ ai có quyền xử lý; STAFF chỉ tự nhận yêu cầu chưa có người xử lý. */
export async function assignInquiry(
  db: PrismaClient,
  actor: Actor,
  input: { code: string; userId: string | null },
  now = new Date(),
) {
  const selfAssign = input.userId === actor.id;
  if (!can(actor.role, "inquiry.assign") && !(selfAssign && can(actor.role, "inquiry.self_assign"))) {
    throw new AppError("FORBIDDEN", "Bạn không có quyền gán yêu cầu này.");
  }
  return db.$transaction(async (tx) => {
    const inq = await lockInquiry(tx, input.code);
    if (!can(actor.role, "inquiry.assign") && inq.assignedUserId && inq.assignedUserId !== actor.id) {
      throw new AppError("CONFLICT", "Yêu cầu đã có người nhận xử lý.");
    }
    if (input.userId) {
      const target = await tx.user.findUnique({ where: { id: input.userId } });
      if (!target?.isActive || !can(target.role, "inquiry.process")) {
        throw new AppError("VALIDATION_ERROR", "Người được gán không hợp lệ.");
      }
    }
    await tx.inquiry.update({ where: { id: inq.id }, data: { assignedUserId: input.userId } });
    await writeAudit(tx, {
      actorId: actor.id,
      action: "inquiry.assign",
      entityType: "inquiry",
      entityId: inq.id,
      before: { assignedUserId: inq.assignedUserId },
      after: { assignedUserId: input.userId },
      ipHash: actor.ipHash,
      at: now,
    });
    return { code: inq.inquiryCode, assignedUserId: input.userId };
  });
}

// ---------------------------------------------------------------- Tạo yêu cầu thủ công (D-011)

const S = createInquiryInputSchema.shape;
export const manualInquiryInputSchema = z.object({
  customerName: S.customerName,
  phone: S.phone,
  items: S.items,
  provinceCode: S.provinceCode,
  districtCode: S.districtCode,
  wardCode: S.wardCode,
  address: S.address,
  note: S.note,
  source: z.enum(["PHONE", "ZALO_CHAT"], { error: "Chọn kênh khách đặt." }),
});

export async function createManualInquiry(
  db: PrismaClient,
  actor: Actor,
  input: z.input<typeof manualInquiryInputSchema>,
  now = new Date(),
) {
  assertCan(actor, "inquiry.create_manual");
  const parsed = manualInquiryInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError("VALIDATION_ERROR", "Dữ liệu chưa hợp lệ.", { fields: zodFields(parsed.error) });
  }
  const { source, ...rest } = parsed.data;
  const result = await createInquiry(
    db,
    { ...rest, consent: true, tracking: {}, antiSpam: { startedAt: 0 }, idempotencyKey: null },
    {
      now,
      ipHash: null,
      userAgent: null,
      siteHost: null,
      siteUrl: "",
      allowUnpublished: true,
      notifyChannels: [],
      manual: { source, actorId: actor.id },
    },
  );
  if (!result.ok) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Dữ liệu chưa hợp lệ.",
      result.kind === "validation" ? { fields: result.fields } : {},
    );
  }
  await writeAudit(db, {
    actorId: actor.id,
    action: "inquiry.create_manual",
    entityType: "inquiry",
    entityId: result.inquiryCode,
    after: { source },
    ipHash: actor.ipHash,
    at: now,
  });
  return { code: result.inquiryCode };
}

// ---------------------------------------------------------------- Đếm theo trạng thái (tab danh sách)

export async function countInquiriesByStatus(db: PrismaClient, actor: Actor) {
  assertCan(actor, "inquiry.view");
  const rows = await db.inquiry.groupBy({ by: ["status"], _count: { _all: true } });
  return Object.fromEntries(rows.map((r) => [r.status, r._count._all])) as Partial<
    Record<InquiryStatusName, number>
  >;
}
type InquiryStatusName = (typeof INQUIRY_STATUSES)[number];
