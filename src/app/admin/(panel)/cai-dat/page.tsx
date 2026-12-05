import type { Metadata } from "next";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { CheckboxField, TextArea, TextField } from "@/components/admin/fields";
import { Card, Notice, PageHeader, Pill } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/modules/admin/guard";
import { can } from "@/modules/auth/domain/permissions";
import { type EditableSettingKey, OWNER_CONFIRM_KEYS, SOCIAL_KEYS } from "@/modules/content/server/admin";
import { updateSettingsAction } from "./actions";

export const metadata: Metadata = { title: "Cài đặt" };

const FIELDS: { key: EditableSettingKey; label: string; area?: boolean; hint?: string; max: number }[] = [
  {
    key: "brand_name",
    label: "Tên thương hiệu",
    max: 80,
    hint: "Để trống nếu chưa chốt – website dùng tên sản phẩm.",
  },
  { key: "hotline", label: "Hotline", max: 30, hint: "Nút Gọi chỉ hiện khi có hotline hợp lệ." },
  { key: "zalo_url", label: "Link Zalo", max: 200, hint: "Dạng https://zalo.me/…" },
  { key: "email", label: "Email", max: 120 },
  { key: "address", label: "Địa chỉ", max: 300, area: true },
  { key: "working_hours", label: "Giờ làm việc", max: 120 },
  { key: "service_area", label: "Khu vực phục vụ", max: 300, area: true },
  { key: "legal_info", label: "Thông tin pháp lý (giấy phép, MST…)", max: 500, area: true },
  { key: "google_business_profile_url", label: "Google Business Profile", max: 300 },
  {
    key: "gtm_id",
    label: "Google Tag Manager ID",
    max: 20,
    hint: "Dạng GTM-XXXXXXX. Để trống = tắt theo dõi.",
  },
];
const SOCIAL_LABELS: Record<(typeof SOCIAL_KEYS)[number], string> = {
  facebook: "Facebook",
  tiktok: "TikTok",
  youtube: "YouTube",
  instagram: "Instagram",
};

const asStr = (v: unknown) => (typeof v === "string" ? v : "");

export default async function SettingsPage() {
  const user = await requireAdminPage({ permission: "settings.edit", path: "/admin/cai-dat" });
  const isOwner = can(user.role, "content.publish_owner_confirmed");
  const rows = await db.siteSetting.findMany();
  const m = new Map(rows.map((r) => [r.key, r]));
  const social = (m.get("social_links")?.value ?? {}) as Record<string, unknown>;

  const confirmBox = (key: string) => {
    if (!OWNER_CONFIRM_KEYS.has(key)) return null;
    const confirmed = !!m.get(key)?.isConfirmed;
    return isOwner ? (
      <CheckboxField
        name={`confirmed.${key}`}
        label="Chủ kinh doanh xác nhận thông tin này chính xác"
        defaultChecked={confirmed}
      />
    ) : (
      <div>
        {confirmed ? (
          <Pill tone="success">Chủ đã xác nhận</Pill>
        ) : (
          <Pill tone="warning">Chờ chủ xác nhận</Pill>
        )}
      </div>
    );
  };

  return (
    <>
      <PageHeader
        title="Cài đặt"
        description="Thông tin liên hệ, thương hiệu và theo dõi. Ô để trống → website tự ẩn phần tương ứng."
      />
      <ActionForm action={updateSettingsAction} className="grid max-w-[860px] gap-5">
        {isOwner && <input type="hidden" name="_confirmable" value="1" />}
        <Notice>
          Thông tin thương hiệu, liên hệ và pháp lý chỉ được dùng cho dữ liệu có cấu trúc (Google) khi chủ
          kinh doanh xác nhận. Người khác sửa → tự bỏ xác nhận.
        </Notice>
        <Card title="Thông tin doanh nghiệp">
          <div className="grid gap-5">
            {FIELDS.map((f) => (
              <div key={f.key} className="grid gap-2">
                {f.area ? (
                  <TextArea
                    name={f.key}
                    label={f.label}
                    rows={2}
                    maxLength={f.max}
                    defaultValue={asStr(m.get(f.key)?.value)}
                    hint={f.hint}
                  />
                ) : (
                  <TextField
                    name={f.key}
                    label={f.label}
                    maxLength={f.max}
                    defaultValue={asStr(m.get(f.key)?.value)}
                    hint={f.hint}
                  />
                )}
                {confirmBox(f.key)}
              </div>
            ))}
          </div>
        </Card>
        <Card title="Mạng xã hội">
          <div className="grid gap-4 sm:grid-cols-2">
            {SOCIAL_KEYS.map((k) => (
              <TextField
                key={k}
                name={`social.${k}`}
                label={SOCIAL_LABELS[k]}
                type="url"
                defaultValue={asStr(social[k])}
                placeholder="https://…"
              />
            ))}
            <div className="sm:col-span-2">{confirmBox("social_links")}</div>
          </div>
        </Card>
        <Notice tone="neutral">
          Logo, GA4, Meta Pixel và chống spam (Turnstile) chưa cấu hình ở đây – đang chờ quyết định liên quan.
        </Notice>
        <div>
          <SubmitButton>Lưu cài đặt</SubmitButton>
        </div>
      </ActionForm>
    </>
  );
}
