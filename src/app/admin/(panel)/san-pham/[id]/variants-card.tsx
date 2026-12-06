/**
 * "Các loại & giá" (D-047): mỗi loại một form riêng (lưu/xóa độc lập) + form thêm loại.
 * Giá sản phẩm hiển thị ngoài trang = giá thấp nhất trong các loại đang bán (hệ thống tự tính).
 */
import { ActionForm, FieldError, SubmitButton } from "@/components/admin/action-form";
import { Card, Hint, inputCls, Notice } from "@/components/admin/ui";
import { cn } from "@/lib/cn";
import { formatVnd } from "@/lib/format";
import { createVariantAction, deleteVariantAction, updateVariantAction } from "../actions";

export interface VariantRow {
  id: string;
  name: string;
  specification: string | null;
  price: bigint;
  isActive: boolean;
  sortOrder: number;
  orderCount: number;
}

const ROW = "grid gap-3 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1.6fr)_9rem_5rem] sm:items-start";

function Fields({ v, idp, locked }: { v?: VariantRow; idp: string; locked: boolean }) {
  const lockCls = locked && "bg-cream-50 text-gray-500";
  return (
    <>
      <div className={ROW}>
        <div>
          <label htmlFor={`${idp}-name`} className="mb-1 block text-xs font-semibold text-brown-700">
            Tên loại *
          </label>
          <input
            id={`${idp}-name`}
            name="name"
            defaultValue={v?.name}
            maxLength={80}
            placeholder="vd: Loại VIP"
            readOnly={locked}
            className={cn(inputCls, lockCls)}
          />
          <FieldError name="name" />
        </div>
        <div>
          <label htmlFor={`${idp}-spec`} className="mb-1 block text-xs font-semibold text-brown-700">
            Quy cách
          </label>
          <input
            id={`${idp}-spec`}
            name="specification"
            defaultValue={v?.specification ?? ""}
            maxLength={200}
            placeholder="vd: Chân to · nặng trên 3 kg"
            readOnly={locked}
            className={cn(inputCls, lockCls)}
          />
          <FieldError name="specification" />
        </div>
        <div>
          <label htmlFor={`${idp}-price`} className="mb-1 block text-xs font-semibold text-brown-700">
            Giá (VNĐ) *
          </label>
          <input
            id={`${idp}-price`}
            name="price"
            inputMode="numeric"
            defaultValue={v ? v.price.toString() : ""}
            placeholder="1500000"
            readOnly={locked}
            className={cn(inputCls, lockCls)}
          />
          <FieldError name="price" />
        </div>
        <div>
          <label htmlFor={`${idp}-sort`} className="mb-1 block text-xs font-semibold text-brown-700">
            Thứ tự
          </label>
          <input
            id={`${idp}-sort`}
            name="sortOrder"
            type="number"
            min={0}
            max={999}
            defaultValue={v?.sortOrder ?? 0}
            readOnly={locked}
            className={cn(inputCls, lockCls)}
          />
          <FieldError name="sortOrder" />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold text-brown-900">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={v?.isActive ?? true}
          disabled={locked}
          className="size-4 accent-bordeaux-700"
        />
        Đang bán (hiện trên trang web)
      </label>
    </>
  );
}

export function VariantsCard({
  productId,
  unit,
  variants,
  canEdit,
}: {
  productId: string;
  unit: string | null;
  variants: VariantRow[];
  canEdit: boolean;
}) {
  const active = variants.filter((v) => v.isActive);
  const from = active.length ? active.reduce((m, v) => (v.price < m ? v.price : m), active[0]!.price) : null;
  return (
    <Card title="Các loại & giá">
      <div className="grid gap-4">
        <Hint>
          Mỗi loại một giá cố định{unit ? ` theo ${unit}` : ""}. Trang web hiện giá{" "}
          <b>{from !== null ? `từ ${formatVnd(Number(from))}` : "– (chưa có loại đang bán)"}</b> – tự tính từ
          các loại đang bán. Loại đã có yêu cầu đặt hàng không xóa được, chỉ ẩn (bỏ “Đang bán”).
        </Hint>
        {!canEdit && <Notice tone="warning">Chỉ chủ kinh doanh / quản trị sửa được loại & giá.</Notice>}
        {variants.length === 0 && <Notice>Chưa có loại nào. Thêm loại đầu tiên ở dưới.</Notice>}

        {variants.map((v) => (
          <div
            key={v.id}
            className={cn("grid gap-3 rounded-sm border border-gray-200 p-3", !v.isActive && "bg-cream-50")}
          >
            <ActionForm action={updateVariantAction} className="grid gap-3">
              <input type="hidden" name="id" value={v.id} />
              <Fields v={v} idp={`v-${v.id}`} locked={!canEdit} />
              {canEdit && (
                <div className="flex flex-wrap items-center gap-3">
                  <SubmitButton variant="outline">Lưu loại</SubmitButton>
                  <span className="text-xs text-gray-500">
                    {v.orderCount > 0 ? `Đã có ${v.orderCount} dòng yêu cầu` : "Chưa có yêu cầu"}
                    {!v.isActive && " · Đang ẩn"}
                  </span>
                </div>
              )}
            </ActionForm>
            {canEdit && v.orderCount === 0 && (
              <ActionForm
                action={deleteVariantAction}
                confirm={`Xóa loại “${v.name}”? Không hoàn tác được.`}
                className="-mt-1"
              >
                <input type="hidden" name="id" value={v.id} />
                <SubmitButton variant="ghost" className="min-h-8 px-0 text-error-700 underline">
                  Xóa loại này
                </SubmitButton>
              </ActionForm>
            )}
          </div>
        ))}

        {canEdit && (
          <ActionForm
            action={createVariantAction}
            resetOnSuccess
            className="grid gap-3 rounded-sm border border-dashed border-gray-300 p-3"
          >
            <p className="m-0 text-sm font-semibold text-brown-900">Thêm loại</p>
            <input type="hidden" name="productId" value={productId} />
            <Fields idp="v-new" locked={false} />
            <div>
              <SubmitButton>Thêm loại</SubmitButton>
            </div>
          </ActionForm>
        )}
      </div>
    </Card>
  );
}
