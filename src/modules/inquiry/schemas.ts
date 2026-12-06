/**
 * Zod schema cho form đặt hàng – dùng chung client (React Hook Form) và server (Route Handler).
 * Thông báo lỗi lấy từ docs/microcopy.md §7.
 * Server KHÔNG nhận: giá, tên sản phẩm, phí, quy cách sơ chế, trạng thái, nguồn khách.
 */
import { z } from "zod";
import { PRODUCT_CODES } from "@/modules/product/domain/catalog";
import { normalizeVnPhone } from "./domain/phone";
import { productRequiresServiceType, SERVICE_TYPES } from "./domain/service-rules";

/**
 * Nhiều sản phẩm trong một lần gửi (D-047, thay D-008). Mỗi dòng = (sản phẩm, loại, hình thức nhận):
 * gà biếu có thể chia vài con nhận sống, vài con làm thịt hộ. Giới hạn chống nhập nhầm.
 */
export const MAX_ITEMS_PER_INQUIRY = 20;

const NAME_RE = /^[\p{L}\p{M}\s.'-]+$/u;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

/**
 * Quy tắc hình thức nhận đặt ở CẤP DÒNG (không phải cấp form): Zod bỏ qua refine của object
 * khi object đó đã có lỗi, nên nếu đặt ở cấp form thì lỗi "chọn hình thức nhận" chỉ hiện
 * sau khi khách sửa xong mọi trường khác.
 */
export const inquiryItemInputSchema = z
  .object({
    productCode: z.enum(PRODUCT_CODES, { error: "Vui lòng chọn sản phẩm." }),
    /** Loại đã chọn (D-047). Bắt buộc khi sản phẩm có loại đang bán – kiểm tra theo DB ở server. */
    variantId: z.uuid("Loại không hợp lệ.").optional().nullable(),
    quantity: z.coerce
      .number({ error: "Vui lòng nhập số lượng." })
      .int("Số lượng phải là số nguyên.")
      .min(1, "Số lượng tối thiểu là 1.")
      .max(999, "Số lượng quá lớn – vui lòng gọi hotline."),
    serviceType: z.enum(SERVICE_TYPES).optional().nullable(),
  })
  .superRefine((item, ctx) => {
    const requires = productRequiresServiceType(item.productCode);
    if (requires && !item.serviceType) {
      ctx.addIssue({ code: "custom", path: ["serviceType"], message: "Vui lòng chọn hình thức nhận." });
    }
    if (!requires && item.serviceType) {
      ctx.addIssue({
        code: "custom",
        path: ["serviceType"],
        message: "Sản phẩm này không có lựa chọn hình thức nhận.",
      });
    }
  });

export const trackingInputSchema = z
  .object({
    utmSource: optionalText(100),
    utmMedium: optionalText(100),
    utmCampaign: optionalText(150),
    utmTerm: optionalText(150),
    utmContent: optionalText(150),
    referrer: optionalText(500),
    landingPath: optionalText(300),
    gclid: optionalText(200),
    fbclid: optionalText(300),
  })
  .partial()
  .default({});

export const createInquiryInputSchema = z
  .object({
    customerName: z
      .string({ error: "Vui lòng nhập họ tên." })
      .trim()
      .min(2, { error: "Vui lòng nhập họ tên.", abort: true })
      .max(80, "Họ tên tối đa 80 ký tự.")
      .regex(NAME_RE, "Họ tên chỉ gồm chữ cái và khoảng trắng."),
    phone: z.string({ error: "Số điện thoại chưa đúng (10 số, bắt đầu bằng 0)." }).transform((v, ctx) => {
      const normalized = normalizeVnPhone(v);
      if (!normalized) {
        ctx.addIssue({ code: "custom", message: "Số điện thoại chưa đúng (10 số, bắt đầu bằng 0)." });
        return z.NEVER;
      }
      return normalized;
    }),
    items: z
      .array(inquiryItemInputSchema, { error: "Vui lòng chọn ít nhất một sản phẩm." })
      .min(1, "Vui lòng chọn ít nhất một sản phẩm.")
      .max(MAX_ITEMS_PER_INQUIRY, `Tối đa ${MAX_ITEMS_PER_INQUIRY} dòng sản phẩm mỗi lần gửi.`),
    provinceCode: z
      .string({ error: "Vui lòng chọn tỉnh/thành phố." })
      .trim()
      .min(1, "Vui lòng chọn tỉnh/thành phố."),
    /** Danh mục 63 tỉnh, 3 cấp (D-050): quận/huyện bắt buộc, phường/xã tuỳ chọn. */
    districtCode: z
      .string({ error: "Vui lòng chọn quận/huyện." })
      .trim()
      .min(1, "Vui lòng chọn quận/huyện.")
      .max(10),
    wardCode: optionalText(20),
    address: z
      .string({ error: "Vui lòng nhập địa chỉ chi tiết." })
      .trim()
      .min(5, { error: "Vui lòng nhập địa chỉ chi tiết.", abort: true })
      .max(255, "Địa chỉ tối đa 255 ký tự."),
    note: optionalText(1000),
    consent: z.literal(true, { error: "Vui lòng đồng ý để chúng tôi liên hệ." }),
    tracking: trackingInputSchema,
    antiSpam: z.object({
      hp: z.string().max(200).optional().nullable(),
      startedAt: z.number().int(),
      turnstileToken: z.string().max(4096).optional().nullable(),
    }),
    idempotencyKey: z.uuid().optional().nullable(),
  })
  .superRefine((data, ctx) => {
    // Cùng sản phẩm được nhiều dòng nếu khác loại/hình thức nhận; trùng (sản phẩm, loại, hình thức nhận) → lỗi.
    const keys = data.items.map((it) => `${it.productCode}|${it.variantId ?? ""}|${it.serviceType ?? ""}`);
    if (new Set(keys).size !== keys.length) {
      ctx.addIssue({ code: "custom", path: ["items"], message: "Sản phẩm bị lặp." });
    }
  });

export type CreateInquiryInput = z.input<typeof createInquiryInputSchema>;
export type CreateInquiryData = z.output<typeof createInquiryInputSchema>;
