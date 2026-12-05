/**
 * Mô tả ô nhập cho từng section Landing để Admin sửa bằng form (không sửa JSON thô).
 * Mảng hiển thị đủ số dòng tối đa; dòng để trống bị bỏ khi lưu. Kiểm tra cuối cùng vẫn là
 * landingContentSchemas (landing-content.ts).
 */
import { type LandingSectionKey, REASON_ICONS } from "./landing-content";

export type ScalarField =
  | { kind: "text"; key: string; label: string; max: number; hint?: string; ownerOnly?: boolean }
  | {
      kind: "textarea";
      key: string;
      label: string;
      max: number;
      rows?: number;
      hint?: string;
      ownerOnly?: boolean;
    }
  | { kind: "bool"; key: string; label: string; hint?: string; ownerOnly?: boolean }
  | { kind: "select"; key: string; label: string; options: readonly string[] };

export type LandingField =
  | ScalarField
  | { kind: "group"; key: string; label: string; fields: ScalarField[] }
  | { kind: "strings"; key: string; label: string; max: number; itemMax: number }
  | { kind: "rows"; key: string; label: string; max: number; fields: ScalarField[] };

const eyebrow: ScalarField = { kind: "text", key: "eyebrow", label: "Dòng nhỏ phía trên", max: 80 };
const title: ScalarField = { kind: "text", key: "title", label: "Tiêu đề", max: 160 };
const desc = (max = 300): ScalarField => ({
  kind: "textarea",
  key: "description",
  label: "Mô tả",
  max,
  rows: 2,
});

export const LANDING_FIELDS: Record<LandingSectionKey, LandingField[]> = {
  hero: [
    eyebrow,
    title,
    { kind: "text", key: "titleEmphasis", label: "Cụm từ nhấn mạnh trong tiêu đề", max: 60 },
    desc(400),
    { kind: "text", key: "primaryCtaLabel", label: "Nút chính", max: 40 },
    { kind: "text", key: "secondaryCtaLabel", label: "Nút phụ", max: 40 },
    { kind: "strings", key: "highlights", label: "Điểm nổi bật", max: 4, itemMax: 80 },
  ],
  about: [
    eyebrow,
    title,
    { kind: "textarea", key: "lead", label: "Đoạn mở đầu", max: 500, rows: 3 },
    {
      kind: "rows",
      key: "points",
      label: "Các ý chính",
      max: 6,
      fields: [
        { kind: "text", key: "title", label: "Tiêu đề", max: 80 },
        { kind: "textarea", key: "body", label: "Nội dung", max: 400, rows: 2 },
      ],
    },
    {
      kind: "group",
      key: "origin",
      label: "Nguồn gốc đã xác minh (chỉ hiện khi chủ kinh doanh xác nhận)",
      fields: [
        { kind: "text", key: "title", label: "Tiêu đề", max: 80 },
        { kind: "textarea", key: "body", label: "Nội dung", max: 1000, rows: 4 },
        {
          kind: "bool",
          key: "confirmed",
          label: "Chủ kinh doanh xác nhận thông tin nguồn gốc là chính xác",
          ownerOnly: true,
          hint: "Người khác sửa nội dung → tự bỏ xác nhận.",
        },
      ],
    },
  ],
  products: [eyebrow, title, desc()],
  butcher_service: [eyebrow, title],
  origin_process: [
    eyebrow,
    title,
    desc(),
    {
      kind: "rows",
      key: "tabs",
      label: "Các bước",
      max: 5,
      fields: [
        { kind: "text", key: "label", label: "Nhãn tab", max: 30 },
        { kind: "text", key: "title", label: "Tiêu đề", max: 80 },
        { kind: "textarea", key: "body", label: "Nội dung", max: 1500, rows: 3 },
      ],
    },
  ],
  packaging: [
    eyebrow,
    title,
    desc(),
    {
      kind: "rows",
      key: "columns",
      label: "Cột quy cách",
      max: 3,
      fields: [
        { kind: "text", key: "title", label: "Tiêu đề", max: 60 },
        { kind: "text", key: "badge", label: "Nhãn", max: 40 },
        { kind: "text", key: "appliesTo", label: "Áp dụng cho", max: 200 },
        { kind: "textarea", key: "packaging", label: "Đóng gói", max: 400, rows: 2 },
        {
          kind: "textarea",
          key: "storage",
          label: "Bảo quản (nhiệt độ/thời hạn)",
          max: 400,
          rows: 2,
          ownerOnly: true,
          hint: "Chỉ chủ kinh doanh nhập/sửa.",
        },
      ],
    },
    { kind: "text", key: "policyTitle", label: "Tiêu đề chính sách", max: 80 },
    { kind: "textarea", key: "policyBody", label: "Nội dung chính sách", max: 600, rows: 3 },
  ],
  reasons: [
    eyebrow,
    title,
    {
      kind: "rows",
      key: "items",
      label: "Lý do",
      max: 6,
      fields: [
        { kind: "select", key: "icon", label: "Biểu tượng", options: REASON_ICONS },
        { kind: "text", key: "title", label: "Tiêu đề", max: 80 },
        { kind: "textarea", key: "body", label: "Nội dung", max: 300, rows: 2 },
      ],
    },
  ],
  gallery: [eyebrow, title],
  faq: [eyebrow, title],
  order_form: [
    eyebrow,
    title,
    desc(),
    { kind: "strings", key: "steps", label: "Các bước đặt hàng", max: 4, itemMax: 120 },
  ],
};

/** Tên hiển thị trong Admin khi khối chưa đặt tên riêng. */
export const LANDING_SECTION_LABELS: Record<LandingSectionKey, string> = {
  hero: "Đầu trang (banner)",
  about: "Giới thiệu",
  products: "Sản phẩm",
  butcher_service: "Làm thịt hộ",
  origin_process: "Nguồn gốc & quy trình",
  packaging: "Đóng gói & bảo quản",
  reasons: "Lý do chọn",
  gallery: "Hình ảnh",
  faq: "Hỏi đáp",
  order_form: "Form đặt hàng",
};

/** Tên ô trong form: "c.title", "c.points.2.body", "c.highlights.1". */
export const fieldName = (...parts: (string | number)[]) => ["c", ...parts].join(".");

type Getter = (name: string) => string | null;

function scalar(f: ScalarField, get: Getter, ...path: (string | number)[]): unknown {
  const v = get(fieldName(...path, f.key));
  if (f.kind === "bool") return v === "on" || v === "true";
  return v?.trim() ? v.trim() : undefined;
}

/** Dựng lại đối tượng nội dung từ FormData theo mô tả trường. Dòng trống bị bỏ. */
export function contentFromForm(key: LandingSectionKey, get: Getter): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of LANDING_FIELDS[key]) {
    if (f.kind === "group") {
      const g: Record<string, unknown> = {};
      for (const s of f.fields) g[s.key] = scalar(s, get, f.key);
      out[f.key] = g;
    } else if (f.kind === "strings") {
      const list: string[] = [];
      for (let i = 0; i < f.max; i++) {
        const v = get(fieldName(f.key, i))?.trim();
        if (v) list.push(v);
      }
      out[f.key] = list;
    } else if (f.kind === "rows") {
      const list: Record<string, unknown>[] = [];
      for (let i = 0; i < f.max; i++) {
        const row: Record<string, unknown> = {};
        let filled = false;
        for (const s of f.fields) {
          row[s.key] = scalar(s, get, f.key, i);
          if (s.kind !== "select" && s.kind !== "bool" && row[s.key] !== undefined) filled = true;
        }
        if (filled) list.push(row);
      }
      out[f.key] = list;
    } else {
      out[f.key] = scalar(f, get);
    }
  }
  return out;
}
