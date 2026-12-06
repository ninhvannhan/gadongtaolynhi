/**
 * Nhập danh mục địa giới 3 cấp (63 tỉnh/thành → quận/huyện → phường/xã, trước 01/07/2025) – D-050.
 *   npm run db:seed:locations
 * Nguồn: prisma/seed/locations/dvhc-63-tinh.json (ghi nguồn + giấy phép trong file).
 * Chạy lại được nhiều lần: thêm mục mới, cập nhật tên/tên tìm kiếm, bật lại mục có trong danh mục.
 * KHÔNG xóa mục nào (yêu cầu cũ vẫn tham chiếu được).
 */
import { readFileSync } from "node:fs";
import { db } from "../../src/lib/db";
import { parseLocationData, type LocationData } from "../../src/modules/location/domain/import";

async function main() {
  const raw = JSON.parse(
    readFileSync(new URL("./locations/dvhc-63-tinh.json", import.meta.url), "utf8"),
  ) as LocationData;
  const { provinces, districts, wards } = parseLocationData(raw);

  for (const p of provinces) {
    await db.province.upsert({
      where: { code: p.code },
      create: p,
      update: { name: p.name, slugUnaccent: p.slugUnaccent, sortOrder: p.sortOrder, isActive: true },
    });
  }

  // Quận/huyện, phường/xã: thêm mới theo lô, rồi cập nhật tên những mục đã có mà khác.
  await db.district.createMany({ data: districts, skipDuplicates: true });
  await db.ward.createMany({ data: wards, skipDuplicates: true });

  const existingD = new Map((await db.district.findMany()).map((d) => [d.code, d]));
  for (const d of districts) {
    const e = existingD.get(d.code);
    if (e && (e.name !== d.name || e.provinceCode !== d.provinceCode || !e.isActive)) {
      await db.district.update({ where: { code: d.code }, data: { ...d, isActive: true } });
    }
  }
  const existingW = new Map((await db.ward.findMany()).map((w) => [w.code, w]));
  for (const w of wards) {
    const e = existingW.get(w.code);
    if (
      e &&
      (e.name !== w.name ||
        e.provinceCode !== w.provinceCode ||
        e.districtCode !== w.districtCode ||
        !e.isActive)
    ) {
      await db.ward.update({ where: { code: w.code }, data: { ...w, isActive: true } });
    }
  }

  const counts = await Promise.all([
    db.province.count({ where: { isActive: true } }),
    db.district.count({ where: { isActive: true } }),
    db.ward.count({ where: { isActive: true } }),
  ]);
  console.log(
    `Địa giới: ${counts[0]} tỉnh/thành · ${counts[1]} quận/huyện · ${counts[2]} phường/xã đang hoạt động.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
