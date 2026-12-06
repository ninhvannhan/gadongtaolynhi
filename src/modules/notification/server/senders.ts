/**
 * Kênh gửi thông báo, dựng từ biến môi trường. Kênh thiếu cấu hình → không có sender → không enqueue.
 */
import nodemailer from "nodemailer";
import type { PrismaClient } from "@/generated/prisma/client";
import type { ServerEnv } from "@/lib/env";
import type { NotificationChannelName } from "../domain";
import { googleSheetSender } from "./google-sheet";
import type { NotificationSender, NotificationSenders } from "./outbox";

type NotifyEnv = Pick<
  ServerEnv,
  | "SMTP_HOST"
  | "SMTP_PORT"
  | "SMTP_SECURE"
  | "SMTP_USER"
  | "SMTP_PASSWORD"
  | "NOTIFY_EMAIL_FROM"
  | "NOTIFY_EMAIL_TO"
  | "TELEGRAM_BOT_TOKEN"
  | "TELEGRAM_CHAT_ID"
  | "GOOGLE_SHEETS_WEBHOOK_URL"
  | "GOOGLE_SHEETS_SECRET"
>;

export function telegramSender(
  token: string,
  chatId: string,
  fetchImpl: typeof fetch = fetch,
): NotificationSender {
  return async ({ text }) => {
    const res = await fetchImpl(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(10_000),
    });
    // Không đưa nội dung phản hồi (có thể chứa token trong URL lỗi) vào log.
    if (!res.ok) throw new Error(`Telegram trả về HTTP ${res.status}`);
  };
}

export function emailSender(env: NotifyEnv): NotificationSender | undefined {
  if (!env.SMTP_HOST || !env.NOTIFY_EMAIL_FROM || !env.NOTIFY_EMAIL_TO) return undefined;
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT ?? (env.SMTP_SECURE ? 465 : 587),
    secure: env.SMTP_SECURE,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD ?? "" } : undefined,
    connectionTimeout: 10_000,
    socketTimeout: 15_000,
  });
  const to = env.NOTIFY_EMAIL_TO.split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return async ({ subject, text }) => {
    await transport.sendMail({ from: env.NOTIFY_EMAIL_FROM, to, subject, text });
  };
}

/** `db`: cần cho kênh Google Trang tính (đọc dữ liệu yêu cầu lúc gửi); thiếu → bỏ kênh này. */
export function buildSenders(env: NotifyEnv, db?: PrismaClient): NotificationSenders {
  const senders: NotificationSenders = {};
  const email = emailSender(env);
  if (email) senders.EMAIL = email;
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    senders.TELEGRAM = telegramSender(env.TELEGRAM_BOT_TOKEN, env.TELEGRAM_CHAT_ID);
  }
  if (db && env.GOOGLE_SHEETS_WEBHOOK_URL && env.GOOGLE_SHEETS_SECRET) {
    senders.GOOGLE_SHEET = googleSheetSender(db, env.GOOGLE_SHEETS_WEBHOOK_URL, env.GOOGLE_SHEETS_SECRET);
  }
  return senders;
}

export function configuredChannels(senders: NotificationSenders): NotificationChannelName[] {
  return (Object.keys(senders) as NotificationChannelName[]).filter((c) => senders[c]);
}
