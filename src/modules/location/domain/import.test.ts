import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { compareLocationName, type LocationData, parseLocationData, toUnaccent } from "./import";

const file = JSON.parse(
  readFileSync(new URL("../../../../prisma/seed/locations/dvhc-63-tinh.json", import.meta.url), "utf8"),
) as LocationData;

describe("danh mục địa giới 63 tỉnh (D-050)", () => {
  it("đủ 63 tỉnh/thành, 696 quận/huyện, 10.035 phường/xã, mã không trùng", () => {
    const { provinces, districts, wards } = parseLocationData(file);
    expect([provinces.length, districts.length, wards.length]).toEqual([63, 696, 10035]);
    expect(provinces.find((p) => p.code === "33")?.name).toBe("Tỉnh Hưng Yên");
    const vanGiang = districts.find((d) => d.name === "Huyện Văn Giang");
    expect(wards.some((w) => w.districtCode === vanGiang?.code && w.name === "Xã Liên Nghĩa")).toBe(true);
  });

  it("tỉnh/thành xếp theo tên riêng A→Z", () => {
    const { provinces } = parseLocationData(file);
    const sorted = [...provinces].sort((a, b) => a.sortOrder - b.sortOrder).map((p) => p.name);
    expect(sorted[0]).toBe("Tỉnh An Giang");
    expect(sorted.at(-1)).toBe("Tỉnh Yên Bái");
  });

  it("từ chối dữ liệu sai định dạng hoặc trùng mã", () => {
    expect(() => parseLocationData({ provinces: [["1", "X", []]] })).toThrow(/Mã tỉnh/);
    expect(() =>
      parseLocationData({
        provinces: [
          ["01", "A", []],
          ["01", "B", []],
        ],
      }),
    ).toThrow(/Trùng/);
  });

  it("tên không dấu & so sánh bỏ tiền tố cấp hành chính", () => {
    expect(toUnaccent("Thành phố Hồ Chí Minh")).toBe("thanh pho ho chi minh");
    expect(toUnaccent("Tỉnh Đắk Lắk")).toBe("tinh dak lak");
    expect(compareLocationName("Tỉnh Bắc Ninh", "Thành phố Cần Thơ")).toBeLessThan(0);
  });
});
