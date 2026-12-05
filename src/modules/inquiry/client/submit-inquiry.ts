/**
 * Gửi form đặt hàng tới POST /api/inquiries (api-specification §2) và chuẩn hóa kết quả.
 * 422 (spam), 409, 5xx và lỗi mạng → "server_error" (thông điệp chung, dữ liệu form được giữ).
 */
import type { CreateInquiryInput } from "../schemas";

export type SubmitResult =
  | { kind: "success"; inquiryCode: string; redirectTo: string }
  | { kind: "validation"; fields: Record<string, string> }
  | { kind: "rate_limited" }
  | { kind: "server_error" };

interface ErrorBody {
  error?: { code?: string; fields?: Record<string, string> };
}

export async function submitInquiry(
  payload: CreateInquiryInput,
  signal?: AbortSignal,
): Promise<SubmitResult> {
  let res: Response;
  try {
    res = await fetch("/api/inquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal,
    });
  } catch {
    return { kind: "server_error" };
  }

  if (res.status === 200 || res.status === 201) {
    const body = (await res.json().catch(() => null)) as { inquiryCode?: string; redirectTo?: string } | null;
    if (body?.inquiryCode) {
      return {
        kind: "success",
        inquiryCode: body.inquiryCode,
        redirectTo: body.redirectTo ?? `/cam-on?ma=${encodeURIComponent(body.inquiryCode)}`,
      };
    }
    return { kind: "server_error" };
  }
  if (res.status === 429) return { kind: "rate_limited" };
  if (res.status === 400) {
    const body = (await res.json().catch(() => ({}))) as ErrorBody;
    if (body.error?.code === "VALIDATION_ERROR" && body.error.fields) {
      return { kind: "validation", fields: body.error.fields };
    }
  }
  return { kind: "server_error" };
}

// ------------------------------------------------------------ lead_success (trang cảm ơn)
const LEAD_KEY = "gdt_lead";

export interface LeadInfo {
  code: string;
  itemId: string;
  serviceType: string;
  quantity: number;
  /** Số dòng sản phẩm (nhiều sản phẩm/hình thức nhận trong một yêu cầu). */
  lineCount?: number;
  tracked?: boolean;
}

/** Ghi sau khi server đã lưu (201) để trang cảm ơn bắn lead_success đúng 1 lần. */
export function rememberLead(info: LeadInfo): void {
  try {
    sessionStorage.setItem(LEAD_KEY, JSON.stringify(info));
  } catch {
    /* bỏ qua */
  }
}

export function takeUntrackedLead(code: string): LeadInfo | null {
  try {
    const info = JSON.parse(sessionStorage.getItem(LEAD_KEY) ?? "null") as LeadInfo | null;
    if (!info || info.code !== code || info.tracked) return null;
    sessionStorage.setItem(LEAD_KEY, JSON.stringify({ ...info, tracked: true }));
    return info;
  } catch {
    return null;
  }
}
