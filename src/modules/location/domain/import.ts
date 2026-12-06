/**
 * Đọc & kiểm tra file danh mục địa giới 3 cấp (prisma/seed/locations/dvhc-63-tinh.json) – D-050.
 * Thuần dữ liệu để test được; lỗi định dạng → ném lỗi, không nhập dở dang.
 */

type Pair = [code: string, name: string];
export interface LocationData {
  provinces: [code: string, name: string, districts: [code: string, name: string, wards: Pair[]][]][];
}

/** "Thành phố Hồ Chí Minh" → "thanh pho ho chi minh" (tìm kiếm không dấu). */
export function toUnaccent(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Bỏ tiền tố cấp hành chính để sắp xếp/tìm theo tên riêng: "Tỉnh Hưng Yên" → "Hưng Yên". */
export function stripAdminPrefix(name: string): string {
  return name.replace(/^(Thành phố|Tỉnh|Quận|Huyện|Thị xã|Thị trấn|Phường|Xã)\s+/u, "");
}

/** So sánh theo tên riêng, thứ tự tiếng Việt (dùng cho ô chọn tỉnh, quận/huyện, phường/xã). */
export const compareLocationName = (a: string, b: string) =>
  stripAdminPrefix(a).localeCompare(stripAdminPrefix(b), "vi");

export function parseLocationData(raw: LocationData) {
  const provinces: { code: string; name: string; slugUnaccent: string; sortOrder: number }[] = [];
  const districts: { code: string; provinceCode: string; name: string; slugUnaccent: string }[] = [];
  const wards: {
    code: string;
    provinceCode: string;
    districtCode: string;
    name: string;
    slugUnaccent: string;
  }[] = [];
  const seen = new Set<string>();
  const check = (kind: string, code: unknown, name: unknown, re: RegExp) => {
    if (typeof code !== "string" || !re.test(code))
      throw new Error(`Mã ${kind} không hợp lệ: ${String(code)}`);
    if (typeof name !== "string" || !name.trim() || name.length > 100 || /[<>]/.test(name))
      throw new Error(`Tên ${kind} không hợp lệ: ${code}`);
    const key = `${kind}:${code}`;
    if (seen.has(key)) throw new Error(`Trùng mã ${kind}: ${code}`);
    seen.add(key);
  };

  if (!Array.isArray(raw?.provinces)) throw new Error("File địa giới sai định dạng.");
  raw.provinces.forEach(([pc, pn, ds], i) => {
    check("tỉnh", pc, pn, /^\d{2}$/);
    provinces.push({ code: pc, name: pn.trim(), slugUnaccent: toUnaccent(pn), sortOrder: i + 1 });
    for (const [dc, dn, ws] of ds) {
      check("quận/huyện", dc, dn, /^\d{3}$/);
      districts.push({ code: dc, provinceCode: pc, name: dn.trim(), slugUnaccent: toUnaccent(dn) });
      for (const [wc, wn] of ws) {
        check("phường/xã", wc, wn, /^\d{5}$/);
        wards.push({
          code: wc,
          provinceCode: pc,
          districtCode: dc,
          name: wn.trim(),
          slugUnaccent: toUnaccent(wn),
        });
      }
    }
  });
  // Thứ tự hiển thị tỉnh/thành: theo tên riêng A→Z (gõ chữ cái đầu trong ô chọn là tới).
  [...provinces].sort((a, b) => compareLocationName(a.name, b.name)).forEach((p, i) => (p.sortOrder = i + 1));
  return { provinces, districts, wards };
}
