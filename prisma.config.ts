import { defineConfig, env } from "prisma/config";

// Prisma 7 không tự đọc .env – nạp thủ công nếu file tồn tại (Node ≥ 20.12).
try {
  process.loadEnvFile();
} catch {
  /* không có .env: dùng biến môi trường của hệ thống */
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed/index.ts",
  },
  // `prisma generate` không cần DB (build trên Cloudflare không có DATABASE_URL – D-051);
  // migrate/seed vẫn báo lỗi rõ nếu thiếu.
  ...(process.env.DATABASE_URL && { datasource: { url: env("DATABASE_URL") } }),
});
