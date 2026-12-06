/**
 * Kênh Google Trang tính (D-052): mỗi yêu cầu mới → 1 dòng trong Trang tính của chủ, qua Web App
 * Google Apps Script (docs/google-sheets.md). Chủ đã đồng ý ghi đủ thông tin khách vào Trang tính.
 *  - Outbox chỉ giữ mã yêu cầu; dữ liệu khách đọc từ DB lúc gửi (không lưu thêm bản sao ở đâu khác).
 *  - Script bỏ qua mã đã có → gửi lại khi lỗi mạng không tạo dòng trùng.
 *  - Không ghi dữ liệu khách vào log hay lastError.
 */
import type { PrismaClient } from "@/generated/prisma/client";
import { SERVICE_TYPE_SHORT_LABELS } from "@/modules/inquiry/domain/butcher-service";
import { INQUIRY_SOURCE_LABELS } from "@/modules/inquiry/domain/source";
import type { NotificationSender } from "./outbox";

export const SHEET_HEADER = [
  "Mã yêu cầu",
  "Thời gian",
  "Khách hàng",
  "Số điện thoại",
  "Địa chỉ",
  "Phường/Xã",
  "Quận/Huyện",
  "Tỉnh/Thành",
  "Sản phẩm",
  "Tạm tính (đ)",
  "Ghi chú khách",
  "Nguồn",
  "Xem trong Admin",
] as const;

export type SheetCell = string | number;

const fmtTime = (d: Date) =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
    dateStyle: "short",
    timeStyle: "short",
  }).format(d);

interface SheetInquiry {
  inquiryCode: string;
  createdAt: Date;
  customerName: string;
  phone: string;
  address: string;
  wardName: string | null;
  districtName: string | null;
  provinceName: string;
  note: string | null;
  source: keyof typeof INQUIRY_SOURCE_LABELS;
  items: {
    productNameSnapshot: string;
    variantNameSnapshot: string | null;
    quantity: number;
    priceUnitSnapshot: string | null;
    unitPriceSnapshot: bigint | null;
    serviceType: keyof typeof SERVICE_TYPE_SHORT_LABELS | null;
  }[];
}

/** 1 dòng / yêu cầu, cùng thứ tự với SHEET_HEADER. Sản phẩm: mỗi dòng hàng 1 dòng trong ô. */
export function toSheetRow(inq: SheetInquiry, adminUrl: string, preview = false): SheetCell[] {
  const lines = inq.items.map((it) => {
    const name = it.variantNameSnapshot
      ? `${it.productNameSnapshot} – ${it.variantNameSnapshot}`
      : it.productNameSnapshot;
    const unit = it.priceUnitSnapshot ? ` ${it.priceUnitSnapshot}` : "";
    const service = it.serviceType ? ` (${SERVICE_TYPE_SHORT_LABELS[it.serviceType]})` : "";
    return `${name} × ${it.quantity}${unit}${service}`;
  });
  const priced = inq.items.every((it) => it.unitPriceSnapshot !== null);
  const total = inq.items.reduce((sum, it) => sum + Number(it.unitPriceSnapshot ?? 0n) * it.quantity, 0);
  return [
    preview ? `[XEM TRƯỚC] ${inq.inquiryCode}` : inq.inquiryCode,
    fmtTime(inq.createdAt),
    inq.customerName,
    inq.phone,
    inq.address,
    inq.wardName ?? "",
    inq.districtName ?? "",
    inq.provinceName,
    lines.join("\n"),
    priced ? total : "Chưa đủ giá",
    inq.note ?? "",
    INQUIRY_SOURCE_LABELS[inq.source],
    adminUrl,
  ];
}

export function googleSheetSender(
  db: PrismaClient,
  webhookUrl: string,
  secret: string,
  fetchImpl: typeof fetch = fetch,
): NotificationSender {
  return async (_message, payload) => {
    const inq = await db.inquiry.findUnique({
      where: { inquiryCode: payload.inquiryCode },
      select: {
        inquiryCode: true,
        createdAt: true,
        customerName: true,
        phone: true,
        address: true,
        wardName: true,
        districtName: true,
        provinceName: true,
        note: true,
        source: true,
        items: {
          orderBy: { id: "asc" },
          select: {
            productNameSnapshot: true,
            variantNameSnapshot: true,
            quantity: true,
            priceUnitSnapshot: true,
            unitPriceSnapshot: true,
            serviceType: true,
          },
        },
      },
    });
    if (!inq) throw new Error(`Không tìm thấy yêu cầu ${payload.inquiryCode}`);

    const res = await fetchImpl(webhookUrl, {
      method: "POST",
      // text/plain: Apps Script đọc thân request như nhau, không phát sinh preflight.
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        secret,
        header: SHEET_HEADER,
        row: toSheetRow(inq, payload.adminUrl, payload.preview),
      }),
      redirect: "follow",
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`Google Apps Script trả về HTTP ${res.status}`);
    let body: { ok?: unknown; error?: unknown };
    try {
      body = (await res.json()) as typeof body;
    } catch {
      // Trang HTML (thường là trang đăng nhập Google) → Web App chưa để "Bất kỳ ai" truy cập.
      throw new Error("Apps Script không trả JSON – kiểm tra Web App đã đặt quyền truy cập 'Bất kỳ ai'");
    }
    if (body.ok !== true) {
      const reason = body.error === "unauthorized" ? "sai GOOGLE_SHEETS_SECRET" : "lỗi trong Apps Script";
      throw new Error(`Google Trang tính từ chối: ${reason}`);
    }
  };
}
