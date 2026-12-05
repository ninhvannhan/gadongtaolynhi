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
  datasource: {
    url: env("DATABASE_URL"),
  },
});
