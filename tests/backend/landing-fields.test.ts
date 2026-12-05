import { describe, expect, it } from "vitest";
import { LANDING_SECTION_KEYS, landingContentSchemas } from "@/modules/content/landing-content";
import { contentFromForm, LANDING_FIELDS } from "@/modules/content/landing-fields";

const getter = (m: Record<string, string>) => (k: string) => m[k] ?? null;

describe("landing-fields", () => {
  it("mỗi section đều có mô tả ô nhập, khóa trùng với schema", () => {
    for (const key of LANDING_SECTION_KEYS) {
      const shape = Object.keys(landingContentSchemas[key].shape).sort();
      expect(LANDING_FIELDS[key].map((f) => f.key).sort(), key).toEqual(shape);
    }
  });

  it("form rỗng tạo nội dung hợp lệ (mọi khối tự ẩn)", () => {
    for (const key of LANDING_SECTION_KEYS) {
      expect(landingContentSchemas[key].safeParse(contentFromForm(key, () => null)).success, key).toBe(true);
    }
  });

  it("bỏ dòng trống, giữ thứ tự, đọc nhóm và checkbox", () => {
    const c = contentFromForm(
      "about",
      getter({
        "c.title": " Về chúng tôi ",
        "c.points.0.title": "A",
        "c.points.0.body": "a",
        "c.points.2.title": "C",
        "c.points.2.body": "c",
        "c.origin.body": "Nguồn gốc",
        "c.origin.confirmed": "on",
      }),
    );
    expect(c.title).toBe("Về chúng tôi");
    expect(c.points).toEqual([
      { title: "A", body: "a" },
      { title: "C", body: "c" },
    ]);
    expect(c.origin).toEqual({ title: undefined, body: "Nguồn gốc", confirmed: true });
  });

  it("dòng chỉ có biểu tượng (select) coi là trống", () => {
    const c = contentFromForm("reasons", getter({ "c.items.0.icon": "gift" }));
    expect(c.items).toEqual([]);
  });

  it("danh sách chuỗi", () => {
    const c = contentFromForm("hero", getter({ "c.highlights.1": "Hai", "c.highlights.3": " Bốn " }));
    expect(c.highlights).toEqual(["Hai", "Bốn"]);
  });
});
