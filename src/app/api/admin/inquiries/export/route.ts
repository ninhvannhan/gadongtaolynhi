import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { jsonError, jsonInternalError } from "@/lib/api-response";
import { AppError, isAppError } from "@/lib/errors";
import { newRequestId } from "@/lib/request";
import { actorFromRequest } from "@/modules/admin/guard";
import { can } from "@/modules/auth/domain/permissions";
import { getCurrentSession } from "@/modules/auth/server/current-user";
import { exportInquiriesCsv } from "@/modules/inquiry/server/export";

/** GET /api/admin/inquiries/export?status=&source=&productCode=&serviceType=&q=&assignedUserId= */
export async function GET(req: Request) {
  try {
    const s = await getCurrentSession();
    if (!s) throw new AppError("UNAUTHENTICATED", "Phiên đăng nhập đã hết.");
    if (s.user.mustChangePassword) throw new AppError("FORBIDDEN", "Vui lòng đổi mật khẩu trước.");
    if (!can(s.user.role, "inquiry.export"))
      throw new AppError("FORBIDDEN", "Bạn không có quyền xuất dữ liệu.");
    const sp = new URL(req.url).searchParams;
    const get = (k: string) => sp.get(k) || undefined;
    const assigned = get("assignedUserId");
    const input = {
      status: get("status"),
      source: get("source"),
      productCode: get("productCode"),
      serviceType: get("serviceType"),
      q: get("q"),
      from: get("from"),
      to: get("to"),
      assignedUserId: assigned === "me" ? s.user.id : assigned,
    };
    const now = new Date();
    const actor = await actorFromRequest(s.user);
    const result = await exportInquiriesCsv(db, actor, input as never, now).catch((e: unknown) => {
      if (e && typeof e === "object" && "issues" in e)
        throw new AppError("VALIDATION_ERROR", "Bộ lọc không hợp lệ.");
      throw e;
    });
    const stamp = now.toISOString().slice(0, 10);
    return new NextResponse(result.csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="yeu-cau-${stamp}.csv"`,
        "Cache-Control": "no-store",
        "X-Export-Truncated": result.truncated ? "1" : "0",
      },
    });
  } catch (e) {
    if (isAppError(e)) return jsonError(e);
    return jsonInternalError(e, newRequestId(), "admin.inquiries.export");
  }
}
