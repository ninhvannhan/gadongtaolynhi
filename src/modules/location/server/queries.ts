import "server-only";
import { CACHE_TAGS, cachedQuery } from "@/lib/cache";
import { db } from "@/lib/db";
import { compareLocationName } from "../domain/import";

export interface LocationOption {
  code: string;
  name: string;
}

const byName = (list: LocationOption[]) => [...list].sort((a, b) => compareLocationName(a.name, b.name));

export const listProvinces = cachedQuery(
  async (): Promise<LocationOption[]> =>
    db.province.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { code: true, name: true },
    }),
  "provinces:active",
  [CACHE_TAGS.locations],
);

/** Quận/huyện của một tỉnh (D-050), sắp theo tên riêng A→Z. */
export const listDistricts = cachedQuery(
  async (provinceCode: string): Promise<LocationOption[]> =>
    byName(
      await db.district.findMany({
        where: { provinceCode, isActive: true },
        select: { code: true, name: true },
      }),
    ),
  "districts:by-province",
  [CACHE_TAGS.locations],
);

/** Phường/xã của một quận/huyện (D-050). */
export const listWardsByDistrict = cachedQuery(
  async (districtCode: string): Promise<LocationOption[]> =>
    byName(
      await db.ward.findMany({
        where: { districtCode, isActive: true },
        select: { code: true, name: true },
      }),
    ),
  "wards:by-district",
  [CACHE_TAGS.locations],
);

export const listWards = cachedQuery(
  async (provinceCode: string): Promise<LocationOption[]> =>
    byName(
      await db.ward.findMany({
        where: { provinceCode, isActive: true },
        select: { code: true, name: true },
      }),
    ),
  "wards:by-province",
  [CACHE_TAGS.locations],
);
