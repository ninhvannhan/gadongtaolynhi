/**
 * DỮ LIỆU DEMO – chỉ để xem thử form trên máy dev/staging. KHÔNG chạy ở production.
 * - 3 tỉnh/thành (tên & mã theo danh mục hành chính hiện hành) để chọn được trong form.
 *   Danh sách đầy đủ 34 tỉnh/thành + phường/xã sẽ import khi nguồn dữ liệu được duyệt (D-020).
 * Không tạo giá, hotline, Zalo hay bất kỳ thông tin kinh doanh nào.
 */
import { db } from "../../src/lib/db";

export const DEMO_PROVINCES = [
  { code: "01", name: "Thành phố Hà Nội", slugUnaccent: "thanh pho ha noi", sortOrder: 1 },
  { code: "33", name: "Tỉnh Hưng Yên", slugUnaccent: "tinh hung yen", sortOrder: 2 },
  { code: "79", name: "Thành phố Hồ Chí Minh", slugUnaccent: "thanh pho ho chi minh", sortOrder: 3 },
] as const;

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Không được chạy seed demo ở production.");
  }
  for (const p of DEMO_PROVINCES) {
    await db.province.upsert({ where: { code: p.code }, update: {}, create: p });
  }
  console.log(`Seed demo xong: ${DEMO_PROVINCES.length} tỉnh/thành (chỉ để thử form).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
