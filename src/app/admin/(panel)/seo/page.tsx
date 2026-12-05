import type { Metadata } from "next";
import { ActionForm, FieldError, SubmitButton } from "@/components/admin/action-form";
import { CheckboxField, TextArea, TextField } from "@/components/admin/fields";
import { Card, EmptyState, inputCls, Label, PageHeader, Pill } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/modules/admin/guard";
import { can } from "@/modules/auth/domain/permissions";
import { deleteRedirectAction, deleteSeoAction, saveRedirectAction, saveSeoAction } from "./actions";

export const metadata: Metadata = { title: "SEO & chuyển hướng" };

type Seo = {
  path: string;
  title: string | null;
  description: string | null;
  canonical: string | null;
  noindex: boolean;
};
type Redirect = { id: string; fromPath: string; toPath: string; statusCode: number; isActive: boolean };

function SeoFields({ seo }: { seo?: Seo }) {
  return (
    <div className="grid gap-4">
      <TextField
        name="path"
        label="Đường dẫn trang"
        required
        defaultValue={seo?.path}
        locked={!!seo}
        placeholder="/san-pham/ga-dong-tao-u-muoi"
      />
      <TextField
        name="title"
        label="Tiêu đề SEO"
        maxLength={70}
        defaultValue={seo?.title}
        hint="Tối đa 70 ký tự. Để trống = dùng mặc định."
      />
      <TextArea
        name="description"
        label="Mô tả SEO"
        rows={2}
        maxLength={170}
        defaultValue={seo?.description}
        hint="Tối đa 170 ký tự."
      />
      <TextField
        name="canonical"
        label="Canonical (URL https, tùy chọn)"
        type="url"
        defaultValue={seo?.canonical}
      />
      <CheckboxField
        name="noindex"
        label="Không cho công cụ tìm kiếm lập chỉ mục (noindex)"
        defaultChecked={seo?.noindex}
      />
    </div>
  );
}

function RedirectFields({ r }: { r?: Redirect }) {
  return (
    <div className="grid gap-4 sm:grid-cols-[1fr_1fr_120px]">
      {r && <input type="hidden" name="id" value={r.id} />}
      <TextField
        name="fromPath"
        label="Đường dẫn cũ"
        required
        defaultValue={r?.fromPath}
        placeholder="/duong-dan-cu"
      />
      <TextField
        name="toPath"
        label="Chuyển tới"
        required
        defaultValue={r?.toPath}
        placeholder="/duong-dan-moi"
      />
      <div>
        <Label htmlFor={`sc-${r?.id ?? "new"}`}>Loại</Label>
        <select
          id={`sc-${r?.id ?? "new"}`}
          name="statusCode"
          defaultValue={String(r?.statusCode ?? 301)}
          className={inputCls}
        >
          <option value="301">301 – vĩnh viễn</option>
          <option value="302">302 – tạm thời</option>
        </select>
        <FieldError name="statusCode" />
      </div>
      <CheckboxField
        name="isActive"
        label="Đang bật"
        defaultChecked={r?.isActive ?? true}
        className="sm:col-span-3"
      />
    </div>
  );
}

export default async function SeoAdminPage() {
  const user = await requireAdminPage({ permission: ["content.edit", "seo.redirects"], path: "/admin/seo" });
  const canSeo = can(user.role, "content.edit");
  const canRedirects = can(user.role, "seo.redirects");
  const [seo, redirects] = await Promise.all([
    canSeo ? db.seoMetadata.findMany({ orderBy: { path: "asc" } }) : [],
    canRedirects ? db.redirect.findMany({ orderBy: { fromPath: "asc" } }) : [],
  ]);

  return (
    <>
      <PageHeader
        title="SEO & chuyển hướng"
        description="Ghi đè tiêu đề/mô tả cho từng trang và cấu hình chuyển hướng đường dẫn cũ."
      />
      <div className="grid gap-5">
        {canSeo && (
          <Card title="SEO theo trang" bodyClassName="grid gap-3">
            {seo.length === 0 && (
              <EmptyState>Chưa có cấu hình riêng – các trang dùng tiêu đề/mô tả mặc định.</EmptyState>
            )}
            {seo.map((s) => (
              <details key={s.path} className="rounded-sm border border-gray-200 p-4 [&[open]>summary]:mb-4">
                <summary className="flex cursor-pointer flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold text-brown-900">{s.path}</span>
                  {s.noindex && <Pill tone="warning">noindex</Pill>}
                  <span className="text-brown-600">{s.title}</span>
                </summary>
                <ActionForm action={saveSeoAction} className="grid gap-4">
                  <SeoFields seo={s} />
                  <div>
                    <SubmitButton>Lưu</SubmitButton>
                  </div>
                </ActionForm>
                <ActionForm
                  action={deleteSeoAction}
                  confirm="Xóa cấu hình SEO của trang này?"
                  className="mt-3"
                >
                  <input type="hidden" name="path" value={s.path} />
                  <SubmitButton variant="danger">Xóa cấu hình</SubmitButton>
                </ActionForm>
              </details>
            ))}
            <details className="rounded-sm border border-dashed border-gray-300 p-4 [&[open]>summary]:mb-4">
              <summary className="cursor-pointer text-sm font-semibold text-bordeaux-700">
                + Thêm cấu hình SEO cho trang
              </summary>
              <ActionForm action={saveSeoAction} className="grid gap-4" resetOnSuccess>
                <SeoFields />
                <div>
                  <SubmitButton>Thêm</SubmitButton>
                </div>
              </ActionForm>
            </details>
          </Card>
        )}
        {canRedirects && (
          <Card title="Chuyển hướng" bodyClassName="grid gap-3">
            {redirects.length === 0 && <EmptyState>Chưa có chuyển hướng.</EmptyState>}
            {redirects.map((r) => (
              <details key={r.id} className="rounded-sm border border-gray-200 p-4 [&[open]>summary]:mb-4">
                <summary className="flex cursor-pointer flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold text-brown-900">{r.fromPath}</span>→<span>{r.toPath}</span>
                  <Pill>{r.statusCode}</Pill>
                  {!r.isActive && <Pill tone="warning">Tắt</Pill>}
                </summary>
                <ActionForm action={saveRedirectAction} className="grid gap-4">
                  <RedirectFields r={r} />
                  <div>
                    <SubmitButton>Lưu</SubmitButton>
                  </div>
                </ActionForm>
                <ActionForm action={deleteRedirectAction} confirm="Xóa chuyển hướng này?" className="mt-3">
                  <input type="hidden" name="id" value={r.id} />
                  <SubmitButton variant="danger">Xóa</SubmitButton>
                </ActionForm>
              </details>
            ))}
            <details className="rounded-sm border border-dashed border-gray-300 p-4 [&[open]>summary]:mb-4">
              <summary className="cursor-pointer text-sm font-semibold text-bordeaux-700">
                + Thêm chuyển hướng
              </summary>
              <ActionForm action={saveRedirectAction} className="grid gap-4" resetOnSuccess>
                <RedirectFields />
                <div>
                  <SubmitButton>Thêm</SubmitButton>
                </div>
              </ActionForm>
            </details>
          </Card>
        )}
      </div>
    </>
  );
}
