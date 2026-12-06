/**
 * Tạo yêu cầu đặt hàng từ form public (FR-F01…F12, api-specification.md §2).
 * Mọi giá trị nghiệp vụ (giá, tên, phí, quy cách, trạng thái, nguồn) do server tự gán – không nhận từ client.
 * Một transaction: khách hàng, yêu cầu, dòng sản phẩm (snapshot), bước sơ chế, lịch sử, outbox thông báo.
 */
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import type { NotificationChannelName } from "@/modules/notification/domain";
import { enqueueNotifications } from "@/modules/notification/server/outbox";
import { isPubliclyVisible } from "@/modules/product/domain/visibility";
import { SERVICE_TYPE_SHORT_LABELS } from "../domain/butcher-service";
import { generateInquiryCode } from "../domain/inquiry-code";
import { resolveServiceFields } from "../domain/service-rules";
import { attributeSource } from "../domain/source";
import type { CreateInquiryData } from "../schemas";

export interface CreateInquiryContext {
  now: Date;
  ipHash: string | null;
  userAgent: string | null;
  /** Host của site – referrer cùng host không tính là REFERRAL. */
  siteHost: string | null;
  /** Base URL cho link Admin trong thông báo. */
  siteUrl: string;
  /** Chế độ xem trước (D-032, chỉ dev/staging): nhận cả sản phẩm chưa xuất bản/chưa có giá. */
  allowUnpublished: boolean;
  notifyChannels: readonly NotificationChannelName[];
  /**
   * Nhân viên tạo yêu cầu cho đơn qua điện thoại/Zalo (D-011): nguồn do nhân viên chọn, được nhận sản phẩm
   * chưa niêm yết giá (giá snapshot NULL – D-019), lịch sử ghi người tạo, không gửi thông báo.
   */
  manual?: { source: "PHONE" | "ZALO_CHAT"; actorId: string };
  /** Cho test: sinh mã cố định. */
  generateCode?: () => string;
}

export type CreateInquiryOutcome =
  | { ok: true; inquiryCode: string; replayed: boolean }
  | { ok: false; kind: "validation"; fields: Record<string, string> }
  | { ok: false; kind: "conflict" };

/** Cùng idempotencyKey (FR-F12): trả lại mã cũ nếu cùng SĐT; khác SĐT → xung đột. */
export async function findIdempotentReplay(
  db: Pick<PrismaClient, "inquiry">,
  key: string | null | undefined,
  phone: string,
): Promise<{ inquiryCode: string } | "conflict" | null> {
  if (!key) return null;
  const existing = await db.inquiry.findUnique({
    where: { idempotencyKey: key },
    select: { inquiryCode: true, phone: true },
  });
  if (!existing) return null;
  return existing.phone === phone ? { inquiryCode: existing.inquiryCode } : "conflict";
}

const MAX_CODE_ATTEMPTS = 5;

function quantityRangeMessage(p: { minQuantity: number; maxQuantity: number }, combined: boolean): string {
  return `${combined ? "Tổng số lượng" : "Số lượng"} từ ${p.minQuantity} đến ${p.maxQuantity}.`;
}

export async function createInquiry(
  db: PrismaClient,
  data: CreateInquiryData,
  ctx: CreateInquiryContext,
): Promise<CreateInquiryOutcome> {
  // ---- Kiểm tra theo dữ liệu DB (Zod đã kiểm tra hình thức)
  const fields: Record<string, string> = {};
  const products = await db.product.findMany({
    where: { code: { in: data.items.map((i) => i.productCode) } },
    include: { variants: true },
  });
  const byCode = new Map(products.map((p) => [p.code, p]));
  let previewItem = false;

  const lines = data.items.map((item, i) => {
    const product = byCode.get(item.productCode);
    if (!product) {
      fields[`items.${i}.productCode`] = "Sản phẩm không tồn tại.";
      return null;
    }
    const publicOk = isPubliclyVisible(product);
    if (!publicOk && !ctx.allowUnpublished && !ctx.manual) {
      fields[`items.${i}.productCode`] =
        "Sản phẩm này hiện chưa nhận đặt hàng. Vui lòng gọi hotline để được tư vấn.";
      return null;
    }
    if (!publicOk && !ctx.manual) previewItem = true;
    const service = resolveServiceFields(product.code, item.serviceType);
    if (!service.ok) {
      fields[`items.${i}.serviceType`] =
        service.error === "SERVICE_TYPE_REQUIRED"
          ? "Vui lòng chọn hình thức nhận."
          : "Sản phẩm này không có lựa chọn hình thức nhận.";
      return null;
    }
    // Loại (D-047): sản phẩm có loại đang bán → bắt buộc chọn 1 loại đang bán của đúng sản phẩm đó.
    const active = product.variants.filter((v) => v.isActive);
    let variant: (typeof product.variants)[number] | null = null;
    if (item.variantId) {
      variant = product.variants.find((v) => v.id === item.variantId) ?? null;
      if (!variant || !variant.isActive) {
        fields[`items.${i}.variantId`] = variant
          ? `Loại “${variant.name}” vừa ngừng bán, vui lòng chọn loại khác.`
          : "Loại không thuộc sản phẩm này, vui lòng chọn lại.";
        return null;
      }
    } else if (active.length > 0) {
      fields[`items.${i}.variantId`] = "Vui lòng chọn loại.";
      return null;
    }
    return { product, variant, quantity: item.quantity, service: service.value };
  });

  // Giới hạn số lượng tính theo TỔNG mỗi sản phẩm (gà biếu chia sống/làm thịt hộ vẫn tính chung).
  const totals = new Map<string, { first: number; sum: number }>();
  data.items.forEach((item, i) => {
    const t = totals.get(item.productCode);
    if (t) t.sum += item.quantity;
    else totals.set(item.productCode, { first: i, sum: item.quantity });
  });
  for (const [code, { first, sum }] of totals) {
    const product = byCode.get(code as (typeof data.items)[number]["productCode"]);
    if (!product || fields[`items.${first}.productCode`]) continue;
    if (sum < product.minQuantity || sum > product.maxQuantity) {
      fields[`items.${first}.quantity`] = quantityRangeMessage(
        product,
        data.items.filter((it) => it.productCode === code).length > 1,
      );
    }
  }

  const province = await db.province.findFirst({ where: { code: data.provinceCode, isActive: true } });
  if (!province) fields.provinceCode = "Tỉnh/thành phố không hợp lệ. Vui lòng chọn lại.";
  // Quận/huyện (D-050): bắt buộc, phải thuộc tỉnh đã chọn; phường/xã (nếu có) phải thuộc quận/huyện đó.
  let district: { code: string; name: string } | null = null;
  if (province) {
    district = await db.district.findFirst({
      where: { code: data.districtCode, provinceCode: province.code, isActive: true },
      select: { code: true, name: true },
    });
    if (!district) fields.districtCode = "Quận/huyện không thuộc tỉnh/thành đã chọn. Vui lòng chọn lại.";
  }
  let ward: { code: string; name: string } | null = null;
  if (data.wardCode && district) {
    ward = await db.ward.findFirst({
      where: { code: data.wardCode, districtCode: district.code, isActive: true },
      select: { code: true, name: true },
    });
    if (!ward) fields.wardCode = "Phường/xã không thuộc quận/huyện đã chọn.";
  }

  if (Object.keys(fields).length > 0 || !province) return { ok: false, kind: "validation", fields };
  const items = lines.filter((l): l is NonNullable<typeof l> => l !== null);

  const t = data.tracking ?? {};
  const source = ctx.manual?.source ?? attributeSource(t, ctx.siteHost);
  const genCode = ctx.generateCode ?? (() => generateInquiryCode(ctx.now));

  // ---- Ghi DB (thử lại nếu trùng mã – rất hiếm)
  for (let attempt = 1; attempt <= MAX_CODE_ATTEMPTS; attempt++) {
    const inquiryCode = genCode();
    try {
      await db.$transaction(async (tx) => {
        const customer = await tx.customer.upsert({
          where: { phone: data.phone },
          create: {
            phone: data.phone,
            name: data.customerName,
            firstSeenAt: ctx.now,
            lastSeenAt: ctx.now,
            inquiryCount: 1,
          },
          update: { name: data.customerName, lastSeenAt: ctx.now, inquiryCount: { increment: 1 } },
        });

        await tx.inquiry.create({
          data: {
            inquiryCode,
            customerId: customer.id,
            customerName: data.customerName,
            phone: data.phone,
            provinceCode: province.code,
            provinceName: province.name,
            districtCode: district?.code ?? null,
            districtName: district?.name ?? null,
            wardCode: ward?.code ?? null,
            wardName: ward?.name ?? null,
            address: data.address,
            note: data.note,
            source,
            utmSource: t.utmSource ?? null,
            utmMedium: t.utmMedium ?? null,
            utmCampaign: t.utmCampaign ?? null,
            utmTerm: t.utmTerm ?? null,
            utmContent: t.utmContent ?? null,
            referrer: t.referrer ?? null,
            landingPath: t.landingPath ?? null,
            gclid: t.gclid ?? null,
            fbclid: t.fbclid ?? null,
            status: "NEW",
            idempotencyKey: data.idempotencyKey ?? null,
            ipHash: ctx.ipHash,
            userAgent: ctx.userAgent?.slice(0, 300) ?? null,
            createdAt: ctx.now,
            items: {
              create: items.map(({ product, variant, quantity, service }) => ({
                productId: product.id,
                productCode: product.code,
                productNameSnapshot: product.name,
                variantId: variant?.id ?? null,
                variantNameSnapshot: variant?.name ?? null,
                // Giá chụp theo loại; sản phẩm chưa có loại (xem trước/đơn thủ công) → giá sản phẩm (có thể NULL).
                unitPriceSnapshot: variant ? variant.price : product.price,
                priceUnitSnapshot: product.priceUnit,
                quantity,
                serviceType: service.serviceType,
                serviceFee: service.serviceFee,
                processingType: service.processingType,
                packagingType: service.packagingType,
                processing:
                  service.serviceType === "BUTCHER"
                    ? {
                        create: {
                          stage: "WAITING",
                          history: [{ stage: "WAITING", at: ctx.now.toISOString(), by: null }],
                        },
                      }
                    : undefined,
              })),
            },
            statusHistories: {
              create: {
                fromStatus: null,
                toStatus: "NEW",
                note: ctx.manual ? "Nhân viên tạo từ đơn điện thoại/Zalo" : "Khách gửi form",
                changedBy: ctx.manual?.actorId ?? null,
                createdAt: ctx.now,
              },
            },
            notes: previewItem
              ? {
                  create: {
                    body: "[Hệ thống] Tạo ở chế độ xem trước: sản phẩm chưa xuất bản hoặc chưa có giá tại thời điểm gửi.",
                    createdAt: ctx.now,
                  },
                }
              : undefined,
          },
        });

        await enqueueNotifications(tx, ctx.manual ? [] : ctx.notifyChannels, {
          type: "NEW_INQUIRY",
          inquiryCode,
          items: items.map(({ product, variant, quantity, service }) => ({
            productName: variant ? `${product.name} – ${variant.name}` : product.name,
            quantity,
            serviceLabel: service.serviceType ? SERVICE_TYPE_SHORT_LABELS[service.serviceType] : null,
          })),
          source,
          adminUrl: `${ctx.siteUrl.replace(/\/$/, "")}/admin/yeu-cau/${inquiryCode}`,
          preview: previewItem,
        });
      });
      return { ok: true, inquiryCode, replayed: false };
    } catch (e) {
      if (!(e instanceof Prisma.PrismaClientKnownRequestError) || e.code !== "P2002") throw e;
      // Trùng idempotencyKey do 2 request đồng thời → trả kết quả của request kia.
      const replay = await findIdempotentReplay(db, data.idempotencyKey, data.phone);
      if (replay === "conflict") return { ok: false, kind: "conflict" };
      if (replay) return { ok: true, inquiryCode: replay.inquiryCode, replayed: true };
      // Ngược lại: trùng mã yêu cầu → sinh mã mới.
    }
  }
  throw new Error("Không sinh được mã yêu cầu duy nhất");
}
