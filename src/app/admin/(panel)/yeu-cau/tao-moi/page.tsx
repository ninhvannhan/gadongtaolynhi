import type { Metadata } from "next";
import { ActionForm, FieldError, SubmitButton } from "@/components/admin/action-form";
import { Card, Hint, inputCls, Label, PageHeader } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { formatVnd } from "@/lib/format";
import { requireAdminPage } from "@/modules/admin/guard";
import { createManualAction } from "../actions";
import { ManualInquiryFields } from "./manual-fields";

export const metadata: Metadata = { title: "Tạo yêu cầu" };

/** D-011: nhân viên nhập đơn khách đặt qua điện thoại/Zalo. Giá do hệ thống tự chụp lại. */
export default async function ManualInquiryPage() {
  await requireAdminPage({ permission: "inquiry.create_manual", path: "/admin/yeu-cau/tao-moi" });
  const [products, provinces] = await Promise.all([
    db.product.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        variants: { where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { price: "asc" }] },
      },
    }),
    db.province.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { code: true, name: true },
    }),
  ]);
  return (
    <>
      <PageHeader
        back={{ href: "/admin/yeu-cau", label: "Yêu cầu đặt hàng" }}
        title="Tạo yêu cầu (điện thoại/Zalo)"
        description="Dùng khi khách đặt qua điện thoại hoặc chat Zalo. Giá và quy cách do hệ thống tự gán."
      />
      <Card className="max-w-[720px]">
        <ActionForm action={createManualAction} className="grid gap-4">
          <div>
            <Label htmlFor="source" required>
              Khách đặt qua
            </Label>
            <select id="source" name="source" defaultValue="" className={inputCls}>
              <option value="">Chọn kênh</option>
              <option value="PHONE">Điện thoại</option>
              <option value="ZALO_CHAT">Chat Zalo</option>
            </select>
            <FieldError name="source" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="customerName" required>
                Họ tên khách
              </Label>
              <input id="customerName" name="customerName" maxLength={80} className={inputCls} />
              <FieldError name="customerName" />
            </div>
            <div>
              <Label htmlFor="phone" required>
                Số điện thoại
              </Label>
              <input id="phone" name="phone" inputMode="tel" className={inputCls} />
              <FieldError name="phone" />
            </div>
          </div>
          <ManualInquiryFields
            products={products.map((p) => ({
              code: p.code,
              name: p.name,
              supportsButcher: p.supportsButcherService,
              // Chưa có loại → một dòng "cả sản phẩm" (đơn giá để trống, D-019).
              choices:
                p.variants.length > 0
                  ? p.variants.map((v) => ({
                      variantId: v.id,
                      label: v.name,
                      priceLabel: `${formatVnd(Number(v.price))}${p.priceUnit ? `/${p.priceUnit}` : ""}`,
                    }))
                  : [{ variantId: null, label: null, priceLabel: "chưa có giá" }],
            }))}
            provinces={provinces}
          />
          <div>
            <Label htmlFor="address" required>
              Địa chỉ chi tiết
            </Label>
            <input id="address" name="address" maxLength={255} className={inputCls} />
            <FieldError name="address" />
          </div>
          <div>
            <Label htmlFor="note">Ghi chú của khách</Label>
            <textarea id="note" name="note" rows={3} maxLength={1000} className={inputCls} />
            <Hint>Sản phẩm chưa có giá vẫn tạo được; đơn giá để trống và báo giá khi gọi (D-019).</Hint>
          </div>
          <div>
            <SubmitButton>Tạo yêu cầu</SubmitButton>
          </div>
        </ActionForm>
      </Card>
    </>
  );
}
