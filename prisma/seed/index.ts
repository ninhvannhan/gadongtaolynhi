/**
 * `npm run db:seed` – seed idempotent (xem seed-base.ts).
 */
import { db } from "../../src/lib/db";
import { seedBase } from "./seed-base";

seedBase(db)
  .then(() =>
    console.log(
      "Seed xong: 4 vai trò, 4 sản phẩm (chưa xuất bản), section, FAQ nháp, cài đặt rỗng, trang nội dung.",
    ),
  )
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
