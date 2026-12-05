/**
 * Seed idempotent: chạy lại nhiều lần không ghi đè dữ liệu Admin đã sửa (update: {}).
 * Không tạo tài khoản người dùng – OWNER đầu tiên tạo bằng script riêng (Phase 4).
 * Địa giới hành chính: import riêng khi nguồn dữ liệu được duyệt (Q-UX-02 / D-020).
 */
import { db } from "../../src/lib/db";
import {
  FAQ_SEED,
  LANDING_CONTENT_SEED,
  LANDING_SECTION_SEED,
  PAGE_SEED,
  PRODUCT_SEED,
  REDIRECT_SEED,
  ROLE_SEED,
  SITE_SETTING_KEYS,
} from "./data";

async function main() {
  for (const r of ROLE_SEED) {
    await db.role.upsert({ where: { code: r.code }, update: {}, create: r });
  }
  for (const p of PRODUCT_SEED) {
    await db.product.upsert({ where: { code: p.code }, update: {}, create: p });
  }
  for (const s of LANDING_SECTION_SEED) {
    const content = LANDING_CONTENT_SEED[s.key];
    await db.landingSection.upsert({ where: { key: s.key }, update: {}, create: { ...s, content } });
    // Chỉ điền nội dung nháp cho section còn trống – không ghi đè nội dung Admin đã sửa.
    await db.landingSection.updateMany({ where: { key: s.key, content: { equals: {} } }, data: { content } });
  }
  if ((await db.faq.count()) === 0) {
    await db.faq.createMany({ data: FAQ_SEED.map((f) => ({ ...f, status: "DRAFT" as const })) });
  }
  for (const key of SITE_SETTING_KEYS) {
    await db.siteSetting.upsert({ where: { key }, update: {}, create: { key, value: "" } });
  }
  for (const p of PAGE_SEED) {
    await db.page.upsert({ where: { slug: p.slug }, update: {}, create: p });
  }
  for (const r of REDIRECT_SEED) {
    await db.redirect.upsert({ where: { fromPath: r.fromPath }, update: {}, create: r });
  }
  console.log(
    "Seed xong: 4 vai trò, 4 sản phẩm (chưa xuất bản), section, FAQ nháp, cài đặt rỗng, trang nội dung.",
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
