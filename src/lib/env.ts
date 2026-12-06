/**
 * Kiểm tra biến môi trường phía server lúc khởi động. Thiếu/sai → dừng sớm với thông báo rõ.
 * Chỉ import từ code server (Route Handler, Server Action, script).
 */
import { z } from "zod";

/** Chuỗi rỗng trong .env coi như chưa cấu hình. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), schema.optional());

const serverEnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    SITE_URL: z.url(),
    DATABASE_URL: z.string().startsWith("postgres"),
    SESSION_SECRET: z.string().min(32, "SESSION_SECRET cần ≥ 32 ký tự ngẫu nhiên"),
    IP_HASH_SALT: z.string().min(16),
    ROBOTS_ALLOW_INDEX: z
      .enum(["true", "false"])
      .default("false")
      .transform((v) => v === "true"),
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
    /**
     * Chế độ xem trước (D-026): hiển thị cả sản phẩm chưa xuất bản/chưa có giá và FAQ nháp
     * để review giao diện. Bị cấm ở production.
     */
    CONTENT_PREVIEW: z
      .enum(["true", "false"])
      .default("false")
      .transform((v) => v === "true"),
    /**
     * Nguồn IP khách cho rate limit: "true" = sau Nginx (X-Real-IP / X-Forwarded-For),
     * "cloudflare" = chạy trên Cloudflare Workers (CF-Connecting-IP, do Cloudflare đặt – D-051).
     */
    TRUST_PROXY: z
      .enum(["true", "false", "cloudflare"])
      .default("false")
      .transform((v): boolean | "cloudflare" => (v === "cloudflare" ? v : v === "true")),
    // Thông báo Admin (tùy chọn – kênh nào chưa cấu hình thì bỏ qua)
    SMTP_HOST: optional(z.string()),
    SMTP_PORT: optional(z.coerce.number().int().min(1).max(65535)),
    SMTP_SECURE: z
      .enum(["true", "false"])
      .default("false")
      .transform((v) => v === "true"),
    SMTP_USER: optional(z.string()),
    SMTP_PASSWORD: optional(z.string()),
    NOTIFY_EMAIL_FROM: optional(z.email()),
    NOTIFY_EMAIL_TO: optional(z.string()),
    TELEGRAM_BOT_TOKEN: optional(z.string().regex(/^\d+:[\w-]{20,}$/, "TELEGRAM_BOT_TOKEN sai định dạng")),
    TELEGRAM_CHAT_ID: optional(z.string().regex(/^-?\d+$|^@\w+$/, "TELEGRAM_CHAT_ID sai định dạng")),
    // Google Trang tính (D-052): URL Web App của Apps Script + khóa bí mật dùng chung với script.
    GOOGLE_SHEETS_WEBHOOK_URL: optional(
      z.url().refine((u) => u.startsWith("https://script.google.com/macros/s/"), {
        message:
          "GOOGLE_SHEETS_WEBHOOK_URL phải là URL Web App dạng https://script.google.com/macros/s/…/exec",
      }),
    ),
    GOOGLE_SHEETS_SECRET: optional(z.string().min(16, "GOOGLE_SHEETS_SECRET cần ≥ 16 ký tự ngẫu nhiên")),
  })
  .refine((env) => !(env.NODE_ENV === "production" && env.CONTENT_PREVIEW), {
    path: ["CONTENT_PREVIEW"],
    message: "Không được bật CONTENT_PREVIEW ở production",
  })
  .refine((env) => !env.GOOGLE_SHEETS_WEBHOOK_URL === !env.GOOGLE_SHEETS_SECRET, {
    path: ["GOOGLE_SHEETS_SECRET"],
    message: "Cần đặt cả GOOGLE_SHEETS_WEBHOOK_URL và GOOGLE_SHEETS_SECRET",
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | undefined;

export function getServerEnv(source: NodeJS.ProcessEnv = process.env): ServerEnv {
  if (cached && source === process.env) return cached;
  const parsed = serverEnvSchema.safeParse(source);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Biến môi trường không hợp lệ:\n${lines}`);
  }
  if (source === process.env) cached = parsed.data;
  return parsed.data;
}
