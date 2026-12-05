/**
 * Định dạng phản hồi JSON thống nhất cho Route Handler (api-specification.md §1).
 */
import { NextResponse } from "next/server";
import { AppError } from "./errors";
import { logger } from "./logger";

const NO_STORE = { "Cache-Control": "no-store" };

export function jsonOk(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export function jsonError(err: AppError, requestId?: string): NextResponse {
  const headers: Record<string, string> = { ...NO_STORE };
  if (err.details.retryAfterSec) headers["Retry-After"] = String(err.details.retryAfterSec);
  return NextResponse.json(
    {
      error: {
        code: err.code,
        message: err.message,
        ...(err.details.fields ? { fields: err.details.fields } : {}),
        ...(requestId ? { requestId } : {}),
      },
    },
    { status: err.status, headers },
  );
}

/** Lỗi không lường trước: log đầy đủ phía server, trả thông điệp chung + requestId. */
export function jsonInternalError(e: unknown, requestId: string, context: string): NextResponse {
  logger.error({ err: e, requestId }, `${context}.error`);
  return jsonError(new AppError("INTERNAL_ERROR", "Có lỗi hệ thống. Vui lòng thử lại sau."), requestId);
}
