/**
 * Tài khoản DEMO cho dev/UAT local (4 vai trò, email @demo.local). Từ chối chạy ở production.
 * Mật khẩu lấy từ DEMO_USER_PASSWORD trong .env (không commit) – không có mật khẩu trong mã nguồn.
 *   npm run db:seed:demo-users
 */
import { db } from "../../src/lib/db";
import { checkPasswordPolicy } from "../../src/modules/auth/domain/policy";
import { hashPassword } from "../../src/modules/auth/server/password";

const USERS = [
  { email: "owner@demo.local", name: "Chủ cơ sở (demo)", role: "OWNER" },
  { email: "admin@demo.local", name: "Quản trị (demo)", role: "ADMIN" },
  { email: "staff@demo.local", name: "Nhân viên A (demo)", role: "STAFF" },
  { email: "editor@demo.local", name: "Biên tập (demo)", role: "EDITOR" },
] as const;

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Không chạy seed demo ở production.");
  const password = process.env.DEMO_USER_PASSWORD ?? "";
  if (checkPasswordPolicy(password, "x@demo.local")) {
    throw new Error("Đặt DEMO_USER_PASSWORD (≥ 12 ký tự, không phổ biến) trong .env trước khi chạy.");
  }
  const passwordHash = await hashPassword(password);
  for (const u of USERS) {
    await db.user.upsert({
      where: { email: u.email },
      create: { ...u, passwordHash },
      update: {
        passwordHash,
        isActive: true,
        failedLoginCount: 0,
        lockedUntil: null,
        mustChangePassword: false,
      },
    });
  }
  console.log(`Đã tạo/cập nhật ${USERS.length} tài khoản demo (@demo.local).`);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
