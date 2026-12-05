/**
 * Cấu trúc nội dung từng section Landing (landing_sections.content – JSON).
 * Dùng chung: seed, trang public (đọc) và Admin (Phase 5, ghi).
 * Mọi trường đều tùy chọn: trường trống → khối tương ứng tự ẩn (không hiển thị "Đang cập nhật").
 */
import { z } from "zod";

const text = (max = 300) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

const titled = { eyebrow: text(80), title: text(160) };

export const REASON_ICONS = ["tag", "gift", "vacuum", "phone", "user", "box", "shield", "leaf"] as const;
export type ReasonIcon = (typeof REASON_ICONS)[number];

export const landingContentSchemas = {
  hero: z.object({
    eyebrow: text(80),
    title: text(160),
    /** Cụm từ trong title được in nghiêng nhấn mạnh (tùy chọn). */
    titleEmphasis: text(60),
    description: text(400),
    primaryCtaLabel: text(40),
    secondaryCtaLabel: text(40),
    highlights: z.array(z.string().trim().min(1).max(80)).max(4).default([]),
  }),
  about: z.object({
    ...titled,
    lead: text(500),
    points: z
      .array(z.object({ title: z.string().trim().min(1).max(80), body: z.string().trim().min(1).max(400) }))
      .max(6)
      .default([]),
    /** Khối "Nguồn gốc đã xác minh" – chỉ hiện khi chủ kinh doanh đã xác nhận (BR-C02). */
    origin: z
      .object({ title: text(80), body: text(1000), confirmed: z.boolean().default(false) })
      .prefault({}),
  }),
  products: z.object({ ...titled, description: text(300) }),
  butcher_service: z.object({ ...titled }),
  origin_process: z.object({
    ...titled,
    description: text(300),
    tabs: z
      .array(
        z.object({
          label: z.string().trim().min(1).max(30),
          title: z.string().trim().min(1).max(80),
          body: z.string().trim().min(1).max(1500),
        }),
      )
      .max(5)
      .default([]),
  }),
  packaging: z.object({
    ...titled,
    description: text(300),
    columns: z
      .array(
        z.object({
          title: z.string().trim().min(1).max(60),
          badge: text(40),
          appliesTo: text(200),
          packaging: text(400),
          /** Nhiệt độ/thời hạn – chỉ nhập khi chủ kinh doanh đã xác nhận (BR-C04). */
          storage: text(400),
        }),
      )
      .max(3)
      .default([]),
    policyTitle: text(80),
    policyBody: text(600),
  }),
  reasons: z.object({
    ...titled,
    items: z
      .array(
        z.object({
          icon: z.enum(REASON_ICONS).default("tag"),
          title: z.string().trim().min(1).max(80),
          body: z.string().trim().min(1).max(300),
        }),
      )
      .max(6)
      .default([]),
  }),
  gallery: z.object({ ...titled }),
  faq: z.object({ ...titled }),
  order_form: z.object({
    ...titled,
    description: text(300),
    steps: z.array(z.string().trim().min(1).max(120)).max(4).default([]),
  }),
} as const;

export type LandingSectionKey = keyof typeof landingContentSchemas;
export const LANDING_SECTION_KEYS = Object.keys(landingContentSchemas) as LandingSectionKey[];

export type LandingContent<K extends LandingSectionKey> = z.output<(typeof landingContentSchemas)[K]>;

export function isLandingSectionKey(key: string): key is LandingSectionKey {
  return key in landingContentSchemas;
}

export function parseLandingContent<K extends LandingSectionKey>(
  key: K,
  raw: unknown,
): { ok: true; data: LandingContent<K> } | { ok: false; error: string } {
  const r = landingContentSchemas[key].safeParse(raw ?? {});
  return r.success
    ? { ok: true, data: r.data as LandingContent<K> }
    : { ok: false, error: r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
}
