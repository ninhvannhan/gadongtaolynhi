/**
 * Ghi nội dung (api-specification.md §5): section Landing, FAQ, trang, SEO, redirect, cài đặt.
 * Nội dung nhạy cảm (nguồn gốc, bảo quản, pháp lý – BR-C04): chỉ OWNER xác nhận/xuất bản;
 * người khác sửa nội dung đã xác nhận → tự bỏ xác nhận, trang ẩn khỏi public tới khi chủ duyệt lại.
 */
import { z } from "zod";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { AppError } from "@/lib/errors";
import { type Actor, assertCan, diff, optText, parseOrThrow, reqText } from "@/modules/admin/common";
import { writeAudit } from "@/modules/audit/audit";
import { can } from "@/modules/auth/domain/permissions";
import { isLandingSectionKey, parseLandingContent } from "../landing-content";
import { parseHotline, parseZaloUrl } from "../site-settings";

const isOwner = (a: Actor) => can(a.role, "content.publish_owner_confirmed");

// ---------------------------------------------------------------- Section Landing

export const updateSectionInputSchema = z.object({
  key: z.string(),
  title: optText(120),
  isVisible: z.boolean(),
  sortOrder: z.coerce.number().int().min(0).max(999),
  content: z.unknown(),
});

/** Trường chỉ OWNER được đổi trong nội dung Landing (đường dẫn dạng a.b, mảng dùng "*"). */
export const LANDING_OWNER_ONLY: Record<string, string[]> = {
  about: ["origin.confirmed"],
  packaging: ["columns.*.storage"],
};

function pick(obj: unknown, path: string[]): unknown[] {
  if (path.length === 0) return [obj];
  const [head, ...rest] = path;
  if (obj === null || typeof obj !== "object") return [undefined];
  if (head === "*") return Array.isArray(obj) ? obj.flatMap((x) => pick(x, rest)) : [];
  return pick((obj as Record<string, unknown>)[head!], rest);
}

export async function updateLandingSection(
  db: PrismaClient,
  actor: Actor,
  input: z.input<typeof updateSectionInputSchema>,
) {
  assertCan(actor, "content.edit");
  const data = parseOrThrow(updateSectionInputSchema, input);
  if (!isLandingSectionKey(data.key)) throw new AppError("NOT_FOUND", "Không có section này.");
  const section = await db.landingSection.findUnique({ where: { key: data.key } });
  if (!section) throw new AppError("NOT_FOUND", "Không có section này.");

  const parsed = parseLandingContent(data.key, data.content);
  if (!parsed.ok) throw new AppError("VALIDATION_ERROR", `Nội dung chưa hợp lệ: ${parsed.error}`);
  const content = JSON.parse(JSON.stringify(parsed.data)) as Record<string, unknown>;

  const old = parseLandingContent(data.key, section.content);
  const oldContent = old.ok ? (JSON.parse(JSON.stringify(old.data)) as Record<string, unknown>) : {};
  if (!isOwner(actor)) {
    for (const p of LANDING_OWNER_ONLY[data.key] ?? []) {
      if (JSON.stringify(pick(oldContent, p.split("."))) !== JSON.stringify(pick(content, p.split(".")))) {
        throw new AppError(
          "FORBIDDEN",
          "Nội dung nguồn gốc/bảo quản chỉ chủ kinh doanh (OWNER) được xác nhận hoặc sửa.",
        );
      }
    }
    // Sửa khối nguồn gốc đã xác nhận → bỏ xác nhận
    if (data.key === "about") {
      const o = (oldContent.origin ?? {}) as Record<string, unknown>;
      const n = (content.origin ?? {}) as Record<string, unknown>;
      if (o.confirmed && (o.title !== n.title || o.body !== n.body)) n.confirmed = false;
    }
  }

  const next = { title: data.title, isVisible: data.isVisible, sortOrder: data.sortOrder };
  const d = diff({ ...section, content: oldContent }, { ...next, content });
  if (d.changed.length === 0) return { key: data.key, changed: [] as string[] };
  await db.$transaction(async (tx) => {
    await tx.landingSection.update({
      where: { key: data.key },
      data: { ...next, content: content as Prisma.InputJsonValue, updatedBy: actor.id },
    });
    await writeAudit(tx, {
      actorId: actor.id,
      action: "landing.update",
      entityType: "landing_section",
      entityId: data.key,
      before: d.before,
      after: d.after,
      ipHash: actor.ipHash,
    });
  });
  return { key: data.key, changed: d.changed };
}

// ---------------------------------------------------------------- FAQ

export const faqInputSchema = z.object({
  id: z.uuid().nullish(),
  question: reqText(5, 300, "câu hỏi"),
  answer: reqText(5, 3000, "câu trả lời"),
  productId: z
    .uuid()
    .nullish()
    .or(z.literal(""))
    .transform((v) => v || null),
  sortOrder: z.coerce.number().int().min(0).max(999),
  status: z.enum(["DRAFT", "PUBLISHED"]),
});

export async function saveFaq(db: PrismaClient, actor: Actor, input: z.input<typeof faqInputSchema>) {
  assertCan(actor, "content.edit");
  const { id, ...data } = parseOrThrow(faqInputSchema, input);
  return db.$transaction(async (tx) => {
    const before = id ? await tx.faq.findUnique({ where: { id } }) : null;
    if (id && !before) throw new AppError("NOT_FOUND", "Không tìm thấy câu hỏi.");
    const faq = id ? await tx.faq.update({ where: { id }, data }) : await tx.faq.create({ data });
    const d = diff((before ?? {}) as Record<string, unknown>, data);
    await writeAudit(tx, {
      actorId: actor.id,
      action: id ? "faq.update" : "faq.create",
      entityType: "faq",
      entityId: faq.id,
      before: id ? d.before : undefined,
      after: d.after,
      ipHash: actor.ipHash,
    });
    return { id: faq.id };
  });
}

export async function deleteFaq(db: PrismaClient, actor: Actor, id: string) {
  assertCan(actor, "content.edit");
  await db.$transaction(async (tx) => {
    const faq = await tx.faq.findUnique({ where: { id } });
    if (!faq) throw new AppError("NOT_FOUND", "Không tìm thấy câu hỏi.");
    await tx.faq.delete({ where: { id } });
    await writeAudit(tx, {
      actorId: actor.id,
      action: "faq.delete",
      entityType: "faq",
      entityId: id,
      before: { question: faq.question, status: faq.status },
      ipHash: actor.ipHash,
    });
  });
}

// ---------------------------------------------------------------- Trang nội dung

export const pageInputSchema = z.object({
  id: z.uuid(),
  title: reqText(2, 120, "tiêu đề"),
  body: z.string().max(50_000, "Nội dung quá dài."),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  /** OWNER tích "Tôi xác nhận nội dung này đúng" khi trang cần chủ xác nhận. */
  ownerConfirm: z.boolean().default(false),
});

export async function updatePage(
  db: PrismaClient,
  actor: Actor,
  input: z.input<typeof pageInputSchema>,
  now = new Date(),
) {
  assertCan(actor, "content.edit");
  const data = parseOrThrow(pageInputSchema, input);
  const page = await db.page.findUnique({ where: { id: data.id } });
  if (!page) throw new AppError("NOT_FOUND", "Không tìm thấy trang.");
  const body = data.body.replace(/\r\n/g, "\n").trim();
  if (data.status === "PUBLISHED" && !body) {
    throw new AppError("VALIDATION_ERROR", "Không xuất bản trang rỗng.", {
      fields: { body: "Vui lòng nhập nội dung trước khi xuất bản." },
    });
  }

  let ownerConfirmedAt = page.ownerConfirmedAt;
  if (page.requiresOwnerConfirmation) {
    const contentChanged = body !== page.body || data.title !== page.title;
    if (isOwner(actor)) {
      if (data.ownerConfirm) ownerConfirmedAt = now;
      else if (contentChanged) ownerConfirmedAt = null;
    } else {
      if (data.ownerConfirm)
        throw new AppError("FORBIDDEN", "Chỉ chủ kinh doanh (OWNER) xác nhận nội dung này.");
      if (contentChanged) ownerConfirmedAt = null;
    }
  }
  const next = {
    title: data.title,
    body,
    status: data.status,
    ownerConfirmedAt,
    publishedAt: data.status === "PUBLISHED" ? (page.publishedAt ?? now) : page.publishedAt,
  };
  const d = diff(page, next);
  if (d.changed.length === 0) return { id: page.id, changed: [] as string[], needsOwner: false };
  await db.$transaction(async (tx) => {
    await tx.page.update({ where: { id: page.id }, data: next });
    await writeAudit(tx, {
      actorId: actor.id,
      action: "page.update",
      entityType: "page",
      entityId: page.id,
      before: { ...d.before, body: d.before.body !== undefined ? "(đã sửa)" : undefined },
      after: { ...d.after, body: d.after.body !== undefined ? "(đã sửa)" : undefined },
      ipHash: actor.ipHash,
    });
  });
  return {
    id: page.id,
    changed: d.changed,
    needsOwner: page.requiresOwnerConfirmation && next.status === "PUBLISHED" && !ownerConfirmedAt,
  };
}

// ---------------------------------------------------------------- SEO & redirect

const PATH_RE = /^\/[a-z0-9\-/._~%]*$/i;
const RESERVED = /^\/(admin|api|_next)(\/|$)/;

export const seoInputSchema = z.object({
  path: z.string().trim().regex(PATH_RE, "Đường dẫn phải bắt đầu bằng / (vd /san-pham/ga-dong-tao-u-muoi)."),
  title: optText(70),
  description: optText(170),
  canonical: z
    .union([z.url({ protocol: /^https$/, error: "Canonical phải là URL https." }), z.literal("")])
    .nullish()
    .transform((v) => v || null),
  noindex: z.boolean(),
});

export async function saveSeo(db: PrismaClient, actor: Actor, input: z.input<typeof seoInputSchema>) {
  assertCan(actor, "content.edit");
  const data = parseOrThrow(seoInputSchema, input);
  if (RESERVED.test(data.path))
    throw new AppError("VALIDATION_ERROR", "Không cấu hình SEO cho trang quản trị/API.");
  const before = await db.seoMetadata.findUnique({ where: { path: data.path } });
  await db.$transaction(async (tx) => {
    await tx.seoMetadata.upsert({ where: { path: data.path }, create: data, update: data });
    const d = diff((before ?? {}) as Record<string, unknown>, data);
    await writeAudit(tx, {
      actorId: actor.id,
      action: "seo.save",
      entityType: "seo_metadata",
      entityId: data.path,
      before: before ? d.before : undefined,
      after: d.after,
      ipHash: actor.ipHash,
    });
  });
}

export async function deleteSeo(db: PrismaClient, actor: Actor, path: string) {
  assertCan(actor, "content.edit");
  await db.$transaction(async (tx) => {
    const r = await tx.seoMetadata.deleteMany({ where: { path } });
    if (r.count)
      await writeAudit(tx, {
        actorId: actor.id,
        action: "seo.delete",
        entityType: "seo_metadata",
        entityId: path,
      });
  });
}

export const redirectInputSchema = z
  .object({
    id: z.uuid().nullish(),
    fromPath: z.string().trim().regex(PATH_RE, "Đường dẫn cũ phải bắt đầu bằng /."),
    toPath: z
      .string()
      .trim()
      .refine((v) => PATH_RE.test(v) || /^https:\/\/[^\s]+$/.test(v), "Đích là đường dẫn /… hoặc URL https."),
    statusCode: z.coerce.number().refine((v) => v === 301 || v === 302, "Chỉ dùng 301 hoặc 302."),
    isActive: z.boolean(),
  })
  .refine((v) => v.fromPath !== v.toPath, { path: ["toPath"], message: "Đích trùng đường dẫn cũ." });

export async function saveRedirect(
  db: PrismaClient,
  actor: Actor,
  input: z.input<typeof redirectInputSchema>,
) {
  assertCan(actor, "seo.redirects");
  const { id, ...data } = parseOrThrow(redirectInputSchema, input);
  if (RESERVED.test(data.fromPath) || data.fromPath === "/") {
    throw new AppError("VALIDATION_ERROR", "Không chuyển hướng trang chủ, trang quản trị hoặc API.", {
      fields: { fromPath: "Đường dẫn này không được chuyển hướng." },
    });
  }
  // Chống vòng lặp / chuỗi: đích không được là nguồn của redirect đang bật khác.
  const chain = await db.redirect.findFirst({
    where: { fromPath: data.toPath, isActive: true, ...(id ? { id: { not: id } } : {}) },
  });
  if (chain) {
    throw new AppError("VALIDATION_ERROR", "Đích đang là nguồn của một chuyển hướng khác.", {
      fields: {
        toPath: `“${data.toPath}” đang chuyển tiếp tới “${chain.toPath}” – trỏ thẳng tới đích cuối.`,
      },
    });
  }
  const dup = await db.redirect.findUnique({ where: { fromPath: data.fromPath } });
  if (dup && dup.id !== id) {
    throw new AppError("VALIDATION_ERROR", "Đường dẫn cũ đã có chuyển hướng.", {
      fields: { fromPath: "Đã có chuyển hướng cho đường dẫn này." },
    });
  }
  return db.$transaction(async (tx) => {
    const before = id ? await tx.redirect.findUnique({ where: { id } }) : null;
    if (id && !before) throw new AppError("NOT_FOUND", "Không tìm thấy chuyển hướng.");
    const r = id ? await tx.redirect.update({ where: { id }, data }) : await tx.redirect.create({ data });
    await writeAudit(tx, {
      actorId: actor.id,
      action: id ? "redirect.update" : "redirect.create",
      entityType: "redirect",
      entityId: r.id,
      before: before ?? undefined,
      after: data,
      ipHash: actor.ipHash,
    });
    return { id: r.id };
  });
}

export async function deleteRedirect(db: PrismaClient, actor: Actor, id: string) {
  assertCan(actor, "seo.redirects");
  await db.$transaction(async (tx) => {
    const r = await tx.redirect.findUnique({ where: { id } });
    if (!r) throw new AppError("NOT_FOUND", "Không tìm thấy chuyển hướng.");
    await tx.redirect.delete({ where: { id } });
    await writeAudit(tx, {
      actorId: actor.id,
      action: "redirect.delete",
      entityType: "redirect",
      entityId: id,
      before: r,
    });
  });
}

// ---------------------------------------------------------------- Cài đặt site

/** Khóa được sửa trong Admin. Khóa khác (logo, GA4, Pixel, Turnstile) chờ quyết định liên quan. */
export const EDITABLE_SETTING_KEYS = [
  "brand_name",
  "hotline",
  "zalo_url",
  "email",
  "address",
  "working_hours",
  "service_area",
  "legal_info",
  "google_business_profile_url",
  "gtm_id",
] as const;
export type EditableSettingKey = (typeof EDITABLE_SETTING_KEYS)[number];
export const SOCIAL_KEYS = ["facebook", "tiktok", "youtube", "instagram"] as const;

/** Thông tin thương hiệu/liên hệ/pháp lý: chỉ OWNER đánh dấu "đã xác nhận" (dùng cho JSON-LD). */
export const OWNER_CONFIRM_KEYS = new Set<string>([
  "brand_name",
  "hotline",
  "zalo_url",
  "email",
  "address",
  "legal_info",
  "social_links",
]);

const LIMITS: Record<EditableSettingKey, number> = {
  brand_name: 80,
  hotline: 30,
  zalo_url: 200,
  email: 120,
  address: 300,
  working_hours: 120,
  service_area: 300,
  legal_info: 500,
  google_business_profile_url: 300,
  gtm_id: 20,
};

export interface SettingsInput {
  values: Partial<Record<EditableSettingKey, string>>;
  social: Partial<Record<(typeof SOCIAL_KEYS)[number], string>>;
  confirmed: Partial<Record<string, boolean>>;
}

function validateSetting(key: EditableSettingKey, v: string): string | null {
  if (!v) return null;
  if (v.length > LIMITS[key]) return `Tối đa ${LIMITS[key]} ký tự.`;
  switch (key) {
    case "hotline":
      return parseHotline(v) ? null : "Số hotline chưa đúng (8–12 chữ số).";
    case "zalo_url":
      return parseZaloUrl(v) ? null : "Link Zalo phải dạng https://zalo.me/…";
    case "email":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? null : "Email chưa đúng.";
    case "gtm_id":
      return /^GTM-[A-Z0-9]{4,12}$/.test(v) ? null : "GTM ID dạng GTM-XXXXXXX.";
    case "google_business_profile_url":
      return /^https:\/\/\S+$/.test(v) ? null : "Phải là URL https.";
    default:
      return null;
  }
}

export async function updateSiteSettings(db: PrismaClient, actor: Actor, input: SettingsInput) {
  assertCan(actor, "settings.edit");
  const fields: Record<string, string> = {};
  const values: Record<string, unknown> = {};
  for (const key of EDITABLE_SETTING_KEYS) {
    const v = (input.values[key] ?? "").trim();
    const err = validateSetting(key, v);
    if (err) fields[key] = err;
    values[key] = v;
  }
  const social: Record<string, string> = {};
  for (const k of SOCIAL_KEYS) {
    const v = (input.social[k] ?? "").trim();
    if (v && !/^https:\/\/\S{4,300}$/.test(v)) fields[`social.${k}`] = "Phải là URL https.";
    if (v) social[k] = v;
  }
  values.social_links = social;
  if (Object.keys(fields).length) throw new AppError("VALIDATION_ERROR", "Dữ liệu chưa hợp lệ.", { fields });

  const rows = await db.siteSetting.findMany();
  const current = new Map(rows.map((r) => [r.key, r]));
  const changes: { key: string; value: unknown; isConfirmed: boolean; before: unknown }[] = [];
  for (const [key, value] of Object.entries(values)) {
    const row = current.get(key);
    const valueChanged = JSON.stringify(row?.value ?? "") !== JSON.stringify(value);
    let isConfirmed = row?.isConfirmed ?? false;
    const want = input.confirmed[key];
    if (OWNER_CONFIRM_KEYS.has(key)) {
      if (isOwner(actor)) {
        if (want !== undefined) isConfirmed = want && !!value && JSON.stringify(value) !== "{}";
        else if (valueChanged) isConfirmed = false;
      } else {
        if (want && !row?.isConfirmed)
          throw new AppError("FORBIDDEN", "Chỉ chủ kinh doanh (OWNER) xác nhận thông tin này.");
        if (valueChanged) isConfirmed = false;
      }
    }
    if (valueChanged || isConfirmed !== (row?.isConfirmed ?? false)) {
      changes.push({
        key,
        value,
        isConfirmed,
        before: row ? { value: row.value, isConfirmed: row.isConfirmed } : null,
      });
    }
  }
  if (!changes.length) return { changed: [] as string[] };
  await db.$transaction(async (tx) => {
    for (const c of changes) {
      await tx.siteSetting.upsert({
        where: { key: c.key },
        create: {
          key: c.key,
          value: c.value as Prisma.InputJsonValue,
          isConfirmed: c.isConfirmed,
          updatedBy: actor.id,
        },
        update: { value: c.value as Prisma.InputJsonValue, isConfirmed: c.isConfirmed, updatedBy: actor.id },
      });
      await writeAudit(tx, {
        actorId: actor.id,
        action: "settings.update",
        entityType: "site_setting",
        entityId: c.key,
        before: c.before,
        after: { value: c.value, isConfirmed: c.isConfirmed },
        ipHash: actor.ipHash,
      });
    }
  });
  return { changed: changes.map((c) => c.key) };
}
