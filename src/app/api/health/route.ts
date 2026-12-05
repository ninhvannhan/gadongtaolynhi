/** GET /api/health – kiểm tra sống + DB. Không lộ phiên bản hay cấu hình. */
import { db } from "@/lib/db";
import { jsonOk } from "@/lib/api-response";
import { logger } from "@/lib/logger";

export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return jsonOk({ status: "ok", db: "ok" });
  } catch (e) {
    logger.error({ err: e }, "health.db_error");
    return jsonOk({ status: "degraded", db: "error" }, 503);
  }
}
