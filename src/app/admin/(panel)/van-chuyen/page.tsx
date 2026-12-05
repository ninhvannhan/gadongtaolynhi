import type { Metadata } from "next";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { Card, inputCls, Notice, PageHeader, Pill, type Tone } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { actorFromRequest, requireAdminPage } from "@/modules/admin/guard";
import { can } from "@/modules/auth/domain/permissions";
import { SHIPPING_CATEGORIES } from "@/modules/product/domain/catalog";
import {
  listShippingMatrix,
  SHIPPING_CATEGORY_LABELS,
  SHIPPING_SUPPORT_LABELS,
} from "@/modules/shipping/server";
import { saveProvinceShippingAction } from "./actions";

export const metadata: Metadata = { title: "Vùng giao hàng" };

const TONE: Record<keyof typeof SHIPPING_SUPPORT_LABELS, Tone> = {
  SUPPORTED: "success",
  CONTACT: "warning",
  NOT_SUPPORTED: "danger",
};

export default async function ShippingPage() {
  const user = await requireAdminPage({ permission: "inquiry.view", path: "/admin/van-chuyen" });
  const canEdit = can(user.role, "shipping.edit");
  const { provinces, rules } = await listShippingMatrix(db, await actorFromRequest(user));
  const rule = new Map(rules.map((r) => [`${r.provinceCode}:${r.shippingCategory}`, r]));

  return (
    <>
      <PageHeader
        title="Vùng giao hàng"
        description="Gợi ý khả năng giao theo tỉnh và nhóm hàng – nhân viên tham khảo khi xác nhận với khách, không tự chặn hay đổi yêu cầu."
      />
      <div className="mb-4">
        <Notice tone="neutral">Ô “Chưa thiết lập” nghĩa là cần hỏi chủ kinh doanh; không tự suy diễn.</Notice>
      </div>
      <div className="grid gap-3">
        {provinces.map((p) => (
          <Card key={p.code} title={p.name} bodyClassName="p-4">
            {canEdit ? (
              <ActionForm action={saveProvinceShippingAction} className="grid gap-3">
                <input type="hidden" name="provinceCode" value={p.code} />
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  {SHIPPING_CATEGORIES.map((cat) => {
                    const r = rule.get(`${p.code}:${cat}`);
                    return (
                      <div key={cat} className="grid gap-1.5">
                        <label
                          htmlFor={`s-${p.code}-${cat}`}
                          className="text-sm font-semibold text-brown-900"
                        >
                          {SHIPPING_CATEGORY_LABELS[cat]}
                        </label>
                        <input type="hidden" name={`orig.support.${cat}`} value={r?.support ?? ""} />
                        <input type="hidden" name={`orig.note.${cat}`} value={r?.note ?? ""} />
                        <select
                          id={`s-${p.code}-${cat}`}
                          name={`support.${cat}`}
                          defaultValue={r?.support ?? ""}
                          className={inputCls}
                        >
                          <option value="">Chưa thiết lập</option>
                          {Object.entries(SHIPPING_SUPPORT_LABELS).map(([v, l]) => (
                            <option key={v} value={v}>
                              {l}
                            </option>
                          ))}
                        </select>
                        <input
                          name={`note.${cat}`}
                          aria-label={`Ghi chú ${SHIPPING_CATEGORY_LABELS[cat]} – ${p.name}`}
                          defaultValue={r?.note ?? ""}
                          maxLength={300}
                          placeholder="Ghi chú (tùy chọn)"
                          className={inputCls}
                        />
                      </div>
                    );
                  })}
                </div>
                <div>
                  <SubmitButton variant="outline">Lưu {p.name}</SubmitButton>
                </div>
              </ActionForm>
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                {SHIPPING_CATEGORIES.map((cat) => {
                  const r = rule.get(`${p.code}:${cat}`);
                  return (
                    <div key={cat} className="text-sm">
                      <div className="font-semibold text-brown-900">{SHIPPING_CATEGORY_LABELS[cat]}</div>
                      {r ? (
                        <Pill tone={TONE[r.support]}>{SHIPPING_SUPPORT_LABELS[r.support]}</Pill>
                      ) : (
                        <Pill>Chưa thiết lập</Pill>
                      )}
                      {r?.note && <div className="mt-1 text-brown-600">{r.note}</div>}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}
