/**
 * Kiểm tra biến môi trường phía server lúc khởi động. Thiếu/sai → dừng sớm với thông báo rõ.
 * Chỉ import từ code server (Route Handler, Server Action, script).
 */
import { z } from "zod";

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
  })
  .refine((env) => !(env.NODE_ENV === "production" && env.CONTENT_PREVIEW), {
    path: ["CONTENT_PREVIEW"],
    message: "Không được bật CONTENT_PREVIEW ở production",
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
