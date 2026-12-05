import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { CheckboxField, TextArea, TextField } from "@/components/admin/fields";
import { btnCls, Card, formatDateTime, inputCls, Label, Notice, PageHeader } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/modules/admin/guard";
import { can } from "@/modules/auth/domain/permissions";
import { updatePageAction } from "../../actions";

export const metadata: Metadata = { title: "Sửa trang" };

export default async function PageEditPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireAdminPage({ permission: "content.edit", path: `/admin/noi-dung/trang/${slug}` });
  const page = await db.page.findUnique({ where: { slug } });
  if (!page) notFound();
  const isOwner = can(user.role, "content.publish_owner_confirmed");

  return (
    <>
      <PageHeader
        back={{ href: "/admin/noi-dung/trang", label: "Trang & chính sách" }}
        title={page.title}
        actions={
          <Link href={`/${page.slug}`} target="_blank" className={btnCls("outline")}>
            Xem trang
          </Link>
        }
      />
      <ActionForm action={updatePageAction} className="grid max-w-[860px] gap-5">
        <input type="hidden" name="id" value={page.id} />
        {page.requiresOwnerConfirmation && (
          <Notice tone={page.ownerConfirmedAt ? "success" : "warning"}>
            Trang này cần chủ kinh doanh xác nhận trước khi hiển thị công khai.{" "}
            {page.ownerConfirmedAt
              ? `Đã xác nhận lúc ${formatDateTime(page.ownerConfirmedAt)}. Sửa tiêu đề/nội dung sẽ cần xác nhận lại.`
              : "Hiện chưa được xác nhận."}
          </Notice>
        )}
        <Card>
          <div className="grid gap-4">
            <TextField name="title" label="Tiêu đề" required maxLength={120} defaultValue={page.title} />
            <TextArea
              name="body"
              label="Nội dung"
              rows={16}
              maxLength={50_000}
              defaultValue={page.body}
              hint="Văn bản thường, không định dạng. Một dòng trống để tách đoạn."
            />
            <div className="max-w-[260px]">
              <Label htmlFor="status">Trạng thái</Label>
              <select id="status" name="status" defaultValue={page.status} className={inputCls}>
                <option value="DRAFT">Nháp (ẩn)</option>
                <option value="PUBLISHED">Xuất bản</option>
              </select>
            </div>
            {page.requiresOwnerConfirmation && isOwner && (
              <CheckboxField
                name="ownerConfirm"
                label="Tôi (chủ kinh doanh) xác nhận nội dung trang này là chính xác"
                hint="Bỏ chọn và sửa nội dung sẽ hủy xác nhận hiện tại."
              />
            )}
          </div>
        </Card>
        <div>
          <SubmitButton>Lưu trang</SubmitButton>
        </div>
      </ActionForm>
    </>
  );
}
