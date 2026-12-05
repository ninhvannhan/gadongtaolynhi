/**
 * Tiêu chí nghiệm thu #2: KHÔNG có "Kê gà Đông Tảo" trong giao diện, seed, schema, nội dung.
 * Quét mã nguồn, prisma (schema, migration, seed), prototype design/ và public/.
 * docs/ được loại trừ vì tài liệu nghiệp vụ ghi quy tắc cấm này.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { FAQ_SEED, PAGE_SEED, PRODUCT_SEED } from "../prisma/seed/data";

const ROOT = join(import.meta.dirname, "..");
const SCAN_DIRS = ["src", "prisma", "design", "public", "scripts"];
const SKIP = new Set(["node_modules", "generated", ".next"]);
const EXTS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".mjs",
  ".json",
  ".sql",
  ".prisma",
  ".html",
  ".css",
  ".md",
  ".txt",
  ".xml",
]);
const SELF = relative(ROOT, import.meta.filename);

/** Bỏ dấu tiếng Việt, chữ thường: "Kê gà" → "ke ga" */
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();

const FORBIDDEN = /\bke[\s_-]*ga\b|\bkega\b/;

function* walk(dir: string): Generator<string> {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    if (SKIP.has(name)) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) yield* walk(full);
    else if (EXTS.has(extname(name))) yield full;
  }
}

describe("không có Kê gà Đông Tảo", () => {
  it("trong mã nguồn, schema, migration, seed, prototype", () => {
    const hits: string[] = [];
    for (const d of SCAN_DIRS) {
      for (const file of walk(join(ROOT, d))) {
        const rel = relative(ROOT, file);
        if (rel === SELF) continue;
        const lines = fold(readFileSync(file, "utf8")).split("\n");
        lines.forEach((line, i) => {
          if (FORBIDDEN.test(line)) hits.push(`${rel}:${i + 1}`);
        });
      }
    }
    expect(hits).toEqual([]);
  });

  it("trong dữ liệu seed", () => {
    const text = fold(JSON.stringify({ PRODUCT_SEED, FAQ_SEED, PAGE_SEED }));
    expect(FORBIDDEN.test(text)).toBe(false);
    expect(PRODUCT_SEED).toHaveLength(4);
  });

  it("bộ lọc phát hiện được các biến thể", () => {
    for (const s of ["Kê gà Đông Tảo", "KÊ GÀ", "ke-ga", "kê_gà", "kega"])
      expect(FORBIDDEN.test(fold(s))).toBe(true);
    for (const s of ["kế hoạch", "Chân gà", "kê khai"]) expect(FORBIDDEN.test(fold(s))).toBe(false);
  });
});
