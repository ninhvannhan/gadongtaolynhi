/**
 * Việc định kỳ (cron mỗi 1–5 phút ở production – Phase 7):
 *  - gửi lại thông báo còn chờ / lỗi tạm thời trong outbox
 *  - xóa bucket rate limit và phiên đăng nhập đã hết hạn
 *   npm run jobs:maintenance
 */
import { db } from "../src/lib/db";
import { getServerEnv } from "../src/lib/env";
import { logger } from "../src/lib/logger";
import { pruneRateLimits } from "../src/lib/rate-limit";
import { pruneExpiredSessions } from "../src/modules/auth/server/session";
import { dispatchPendingNotifications } from "../src/modules/notification/server/outbox";
import { buildSenders } from "../src/modules/notification/server/senders";

async function main() {
  const env = getServerEnv();
  const notify = await dispatchPendingNotifications(db, buildSenders(env, db), { limit: 50 });
  const buckets = await pruneRateLimits(db);
  const sessions = await pruneExpiredSessions(db);
  logger.info({ notify, prunedBuckets: buckets, prunedSessions: sessions.count }, "maintenance.done");
}

main()
  .catch((e) => {
    logger.error({ err: e }, "maintenance.error");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
