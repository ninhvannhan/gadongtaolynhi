import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { CheckboxField, TextArea, TextField } from "@/components/admin/fields";
import { btnCls, Card, Notice, PageHeader } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/modules/admin/guard";
import { can } from "@/modules/auth/domain/permissions";
import { updateProductAction } from "../actions";
import { VariantsCard } from "./variants-card";

export const metadata: Metadata = { title: "Sửa sản phẩm" };

export default async function ProductEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireAdminPage({
    permission: ["content.edit", "product.edit_price"],
    path: `/admin/san-pham/${id}`,
  });
  const p = /^[0-9a-f-]{36}$/i.test(id)
    ? await db.product.findUnique({
        where: { id },
        include: {
          variants: {
            orderBy: [{ sortOrder: "asc" }, { price: "asc" }],
            include: { _count: { select: { inquiryItems: true } } },
          },
        },
      })
    : null;
  if (!p) notFound();

  const canPrice = can(user.role, "product.edit_price");
  const canContent = can(user.role, "content.edit");
  const isOwner = can(user.role, "content.publish_owner_confirmed");

  return (
    <>
      <PageHeader
        back={{ href: "/admin/san-pham", label: "Sản phẩm" }}
        title={p.name}
        actions={
          <Link href={`/san-pham/${p.slug}`} target="_blank" className={btnCls("outline")}>
            Xem trang công khai
          </Link>
        }
      />
      <div className="mb-5">
        <VariantsCard
          productId={p.id}
          unit={p.priceUnit}
          canEdit={canPrice}
          variants={p.variants.map((v) => ({ ...v, orderCount: v._count.inquiryItems }))}
        />
      </div>
      <ActionForm action={updateProductAction} className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <input type="hidden" name="id" value={p.id} />
        <div className="grid content-start gap-5">
          <Card title="Nội dung">
            <div className="grid gap-4">
              {!canContent && <Notice tone="warning">Bạn chỉ sửa được giá và trạng thái hiển thị.</Notice>}
              <TextField
                name="name"
                label="Tên sản phẩm"
                required
                maxLength={120}
                defaultValue={p.name}
                locked={!canContent}
              />
              <TextArea
                name="shortDescription"
                label="Mô tả ngắn"
                rows={2}
                maxLength={300}
                defaultValue={p.shortDescription}
                locked={!canContent}
              />
              <TextArea
                name="description"
                label="Mô tả chi tiết"
                rows={6}
                maxLength={5000}
                defaultValue={p.description}
                locked={!canContent}
              />
              <TextArea
                name="specification"
                label="Quy cách"
                rows={3}
                maxLength={2000}
                defaultValue={p.specification}
                locked={!canContent}
              />
              <TextArea
                name="shippingInfo"
                label="Thông tin giao hàng"
                rows={3}
                maxLength={1000}
                defaultValue={p.shippingInfo}
                locked={!canContent}
              />
              <div className="grid gap-4 sm:grid-cols-3">
                <TextField
                  name="minQuantity"
                  label="SL tối thiểu"
                  type="number"
                  defaultValue={p.minQuantity}
                  locked={!canContent}
                />
                <TextField
                  name="maxQuantity"
                  label="SL tối đa"
                  type="number"
                  defaultValue={p.maxQuantity}
                  locked={!canContent}
                />
                <TextField
                  name="sortOrder"
                  label="Thứ tự"
                  type="number"
                  defaultValue={p.sortOrder}
                  locked={!canContent}
                />
              </div>
            </div>
          </Card>
          <Card title="Bảo quản (cần chủ kinh doanh xác nhận)">
            <div className="grid gap-4">
              <TextArea
                name="storageInfo"
                label="Hướng dẫn bảo quản"
                rows={4}
                maxLength={1000}
                defaultValue={p.storageInfo}
                locked={!canContent}
                hint="Chỉ hiển thị công khai sau khi chủ kinh doanh xác nhận. Người khác sửa nội dung → bỏ xác nhận."
              />
              <CheckboxField
                name="storageInfoConfirmed"
                label="Chủ kinh doanh xác nhận thông tin bảo quản là chính xác"
                defaultChecked={p.storageInfoConfirmed}
                locked={!isOwner}
                hint={isOwner ? undefined : "Chỉ chủ kinh doanh (OWNER) đánh dấu được."}
              />
            </div>
          </Card>
        </div>
        <div className="grid content-start gap-5">
          <Card title="Đơn vị & hiển thị">
            <div className="grid gap-4">
              <TextField
                name="priceUnit"
                label="Đơn vị tính"
                maxLength={30}
                defaultValue={p.priceUnit}
                locked={!canPrice}
                placeholder="vd: con, kg, hộp"
                hint="Áp dụng cho mọi loại của sản phẩm."
              />
              <TextArea
                name="priceNote"
                label="Ghi chú giá"
                rows={2}
                maxLength={300}
                defaultValue={p.priceNote}
                locked={!canPrice}
              />
              <CheckboxField
                name="isPublished"
                label="Hiển thị công khai"
                defaultChecked={p.isPublished}
                locked={!canPrice}
                hint="Cần ít nhất một loại đang bán trước khi hiển thị."
              />
              {p.supportsButcherService && (
                <Notice>
                  Sản phẩm có 2 hình thức nhận: gà sống hoặc làm thịt hộ miễn phí (làm sạch, hút chân không
                  nguyên con, không chặt). Quy tắc này cố định, không sửa ở đây.
                </Notice>
              )}
            </div>
          </Card>
          <SubmitButton>Lưu thay đổi</SubmitButton>
        </div>
      </ActionForm>
    </>
  );
}
