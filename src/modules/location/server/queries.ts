import "server-only";
import { CACHE_TAGS, cachedQuery } from "@/lib/cache";
import { db } from "@/lib/db";

export interface LocationOption {
  code: string;
  name: string;
}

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

export const listWards = cachedQuery(
  async (provinceCode: string): Promise<LocationOption[]> =>
    db.ward.findMany({
      where: { provinceCode, isActive: true },
      orderBy: { name: "asc" },
      select: { code: true, name: true },
    }),
  "wards:by-province",
  [CACHE_TAGS.locations],
);
