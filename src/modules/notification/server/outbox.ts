/**
 * Outbox thông báo (D-005): ghi cùng transaction với yêu cầu → không mất thông báo khi kênh ngoài lỗi.
 * Gửi bằng dispatchPendingNotifications() – gọi ngay sau khi tạo yêu cầu (next/server `after`) và
 * định kỳ bằng `npm run notify:dispatch` (cron) để thử lại.
 */
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { logger } from "@/lib/logger";
import {
  formatNewInquiry,
  isNewInquiryPayload,
  MAX_NOTIFICATION_ATTEMPTS,
  type NewInquiryPayload,
  type NotificationChannelName,
  retryDelayMs,
} from "../domain";

export type NotificationSender = (
  message: { subject: string; text: string },
  payload: NewInquiryPayload,
) => Promise<void>;
export type NotificationSenders = Partial<Record<NotificationChannelName, NotificationSender>>;

export async function enqueueNotifications(
  tx: Prisma.TransactionClient,
  channels: readonly NotificationChannelName[],
  payload: NewInquiryPayload,
): Promise<void> {
  if (channels.length === 0) return;
  await tx.notificationOutbox.createMany({
    data: channels.map((channel) => ({ channel, payload: payload as unknown as Prisma.InputJsonValue })),
  });
}

const LEASE_SEC = 5 * 60;

interface ClaimedRow {
  id: string;
  channel: NotificationChannelName;
  payload: unknown;
  attempts: number;
}

export async function dispatchPendingNotifications(
  db: PrismaClient,
  senders: NotificationSenders,
  opts: { limit?: number; now?: Date } = {},
): Promise<{ sent: number; failed: number; retried: number }> {
  const now = opts.now ?? new Date();
  // Nhận việc + đặt lease nguyên tử: nhiều tiến trình chạy song song không gửi trùng.
  const rows = await db.$queryRaw<ClaimedRow[]>`
    UPDATE notification_outbox
    SET attempts = attempts + 1,
        next_attempt_at = ${now}::timestamptz + (${LEASE_SEC}::int * interval '1 second')
    WHERE id IN (
      SELECT id FROM notification_outbox
      WHERE status = 'PENDING' AND next_attempt_at <= ${now}
      ORDER BY created_at
      LIMIT ${opts.limit ?? 20}
      FOR UPDATE SKIP LOCKED
    )
    RETURNING id, channel::text AS channel, payload, attempts`;

  const result = { sent: 0, failed: 0, retried: 0 };
  for (const row of rows) {
    const sender = senders[row.channel];
    let error: string | null = null;
    if (!sender) error = `Kênh ${row.channel} chưa được cấu hình`;
    else if (!isNewInquiryPayload(row.payload)) error = "Payload không hợp lệ";
    else {
      try {
        await sender(formatNewInquiry(row.payload), row.payload);
      } catch (e) {
        error = e instanceof Error ? e.message : String(e);
      }
    }

    if (!error) {
      await db.notificationOutbox.update({
        where: { id: row.id },
        data: { status: "SENT", lastError: null },
      });
      result.sent++;
      continue;
    }
    const giveUp = !sender || row.attempts >= MAX_NOTIFICATION_ATTEMPTS;
    await db.notificationOutbox.update({
      where: { id: row.id },
      data: {
        status: giveUp ? "FAILED" : "PENDING",
        lastError: error.slice(0, 500),
        nextAttemptAt: new Date(now.getTime() + retryDelayMs(row.attempts)),
      },
    });
    logger.warn({ outboxId: row.id, channel: row.channel, attempts: row.attempts, giveUp }, "notify.failed");
    if (giveUp) result.failed++;
    else result.retried++;
  }
  return result;
}
