import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, FieldError, SubmitButton } from "@/components/admin/action-form";
import { CheckboxField, TextArea, TextField } from "@/components/admin/fields";
import { btnCls, Card, inputCls, Label, Notice, PageHeader } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/modules/admin/guard";
import { can } from "@/modules/auth/domain/permissions";
import { isLandingSectionKey, parseLandingContent } from "@/modules/content/landing-content";
import {
  fieldName,
  LANDING_FIELDS,
  LANDING_SECTION_LABELS,
  type ScalarField,
} from "@/modules/content/landing-fields";
import { updateSectionAction } from "../../actions";

export const metadata: Metadata = { title: "Sửa khối trang chủ" };

type Obj = Record<string, unknown>;
const asObj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
const asStr = (v: unknown) => (typeof v === "string" ? v : "");

function Scalar({
  f,
  value,
  path,
  isOwner,
}: {
  f: ScalarField;
  value: unknown;
  path: (string | number)[];
  isOwner: boolean;
}) {
  const name = fieldName(...path, f.key);
  const locked = "ownerOnly" in f && f.ownerOnly && !isOwner;
  const hint = "hint" in f ? f.hint : undefined;
  if (f.kind === "bool") {
    return (
      <CheckboxField
        name={name}
        label={f.label}
        defaultChecked={value === true}
        locked={!!locked}
        hint={hint}
      />
    );
  }
  if (f.kind === "select") {
    return (
      <div>
        <Label htmlFor={`f-${name}`}>{f.label}</Label>
        <select id={`f-${name}`} name={name} defaultValue={asStr(value) || f.options[0]} className={inputCls}>
          {f.options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      </div>
    );
  }
  if (f.kind === "textarea") {
    return (
      <TextArea
        name={name}
        label={f.label}
        rows={f.rows ?? 3}
        maxLength={f.max}
        defaultValue={asStr(value)}
        locked={!!locked}
        hint={hint}
      />
    );
  }
  return (
    <TextField
      name={name}
      label={f.label}
      maxLength={f.max}
      defaultValue={asStr(value)}
      locked={!!locked}
      hint={hint}
    />
  );
}

export default async function SectionEditPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const user = await requireAdminPage({ permission: "content.edit", path: `/admin/noi-dung/muc/${key}` });
  if (!isLandingSectionKey(key)) notFound();
  const section = await db.landingSection.findUnique({ where: { key } });
  if (!section) notFound();
  const parsed = parseLandingContent(key, section.content);
  const content = parsed.ok ? (JSON.parse(JSON.stringify(parsed.data)) as Obj) : asObj(section.content);
  const isOwner = can(user.role, "content.publish_owner_confirmed");

  return (
    <>
      <PageHeader
        back={{ href: "/admin/noi-dung", label: "Nội dung trang chủ" }}
        title={section.title ?? LANDING_SECTION_LABELS[key]}
        actions={
          <Link href="/" target="_blank" className={btnCls("outline")}>
            Xem trang chủ
          </Link>
        }
      />
      {!parsed.ok && (
        <div className="mb-4">
          <Notice tone="danger">
            Nội dung hiện tại sai cấu trúc nên khối đang bị ẩn. Lưu lại để sửa: {parsed.error}
          </Notice>
        </div>
      )}
      <ActionForm action={updateSectionAction} className="grid max-w-[860px] gap-5">
        <input type="hidden" name="key" value={key} />
        <Card title="Cài đặt khối">
          <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
            <TextField
              name="title"
              label="Tên khối (chỉ dùng trong Admin)"
              maxLength={120}
              defaultValue={section.title}
            />
            <TextField name="sortOrder" label="Thứ tự" type="number" defaultValue={section.sortOrder} />
            <CheckboxField
              name="isVisible"
              label="Hiển thị khối này trên trang chủ"
              defaultChecked={section.isVisible}
            />
          </div>
        </Card>
        <Card title="Nội dung">
          <div className="grid gap-5">
            {LANDING_FIELDS[key].map((f) => {
              if (f.kind === "group") {
                const g = asObj(content[f.key]);
                return (
                  <fieldset key={f.key} className="grid gap-3 rounded-sm border border-gray-200 p-4">
                    <legend className="px-1 text-sm font-bold text-brown-900">{f.label}</legend>
                    {f.fields.map((s) => (
                      <Scalar key={s.key} f={s} value={g[s.key]} path={[f.key]} isOwner={isOwner} />
                    ))}
                  </fieldset>
                );
              }
              if (f.kind === "strings") {
                const list = Array.isArray(content[f.key]) ? (content[f.key] as unknown[]) : [];
                return (
                  <fieldset key={f.key} className="grid gap-2">
                    <legend className="mb-1.5 text-sm font-semibold text-brown-900">
                      {f.label}{" "}
                      <span className="font-normal text-brown-600">(tối đa {f.max}, để trống để bỏ)</span>
                    </legend>
                    {Array.from({ length: f.max }, (_, i) => (
                      <input
                        key={i}
                        name={fieldName(f.key, i)}
                        aria-label={`${f.label} ${i + 1}`}
                        defaultValue={asStr(list[i])}
                        maxLength={f.itemMax}
                        className={inputCls}
                      />
                    ))}
                    <FieldError name={`content.${f.key}`} />
                  </fieldset>
                );
              }
              if (f.kind === "rows") {
                const list = Array.isArray(content[f.key]) ? (content[f.key] as unknown[]) : [];
                return (
                  <fieldset key={f.key} className="grid gap-3">
                    <legend className="mb-1.5 text-sm font-semibold text-brown-900">
                      {f.label}{" "}
                      <span className="font-normal text-brown-600">
                        (tối đa {f.max}, dòng trống sẽ bị bỏ)
                      </span>
                    </legend>
                    {Array.from({ length: f.max }, (_, i) => (
                      <details
                        key={i}
                        open={i < list.length}
                        className="rounded-sm border border-gray-200 p-4 [&[open]>summary]:mb-3"
                      >
                        <summary className="cursor-pointer text-sm font-semibold text-brown-700">
                          {i < list.length
                            ? `#${i + 1} – ${asStr(asObj(list[i]).title ?? asObj(list[i]).label) || "…"}`
                            : `Thêm dòng #${i + 1}`}
                        </summary>
                        <div className="grid gap-3">
                          {f.fields.map((s) => (
                            <Scalar
                              key={s.key}
                              f={s}
                              value={asObj(list[i])[s.key]}
                              path={[f.key, i]}
                              isOwner={isOwner}
                            />
                          ))}
                        </div>
                      </details>
                    ))}
                  </fieldset>
                );
              }
              return <Scalar key={f.key} f={f} value={content[f.key]} path={[]} isOwner={isOwner} />;
            })}
          </div>
        </Card>
        <div>
          <SubmitButton>Lưu khối</SubmitButton>
        </div>
      </ActionForm>
    </>
  );
}
