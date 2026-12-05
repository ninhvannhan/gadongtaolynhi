import type { Metadata } from "next";
import { ActionForm, FieldError, SubmitButton } from "@/components/admin/action-form";
import { btnCls, Card, Hint, inputCls, Label, Notice, PageHeader } from "@/components/admin/ui";
import { ACCOUNT_PATH, requireAdminPage } from "@/modules/admin/guard";
import { ROLE_LABELS } from "@/modules/admin/nav";
import { PASSWORD_MIN } from "@/modules/auth/domain/policy";
import { changePasswordAction, logoutEverywhereAction } from "../../actions";

export const metadata: Metadata = { title: "Tài khoản" };

export default async function AccountPage() {
  const user = await requireAdminPage({ path: ACCOUNT_PATH });
  return (
    <>
      <PageHeader title="Tài khoản của tôi" description={`${user.email} · ${ROLE_LABELS[user.role]}`} />
      <div className="grid max-w-[560px] gap-5">
        {user.mustChangePassword && (
          <Notice tone="warning">Bạn đang dùng mật khẩu tạm. Vui lòng đặt mật khẩu mới để tiếp tục.</Notice>
        )}
        <Card title="Đổi mật khẩu">
          <ActionForm action={changePasswordAction} resetOnSuccess className="grid gap-4">
            <div>
              <Label htmlFor="current" required>
                Mật khẩu hiện tại
              </Label>
              <input
                id="current"
                name="current"
                type="password"
                autoComplete="current-password"
                className={inputCls}
              />
              <FieldError name="current" />
            </div>
            <div>
              <Label htmlFor="next" required>
                Mật khẩu mới
              </Label>
              <input id="next" name="next" type="password" autoComplete="new-password" className={inputCls} />
              <Hint>Ít nhất {PASSWORD_MIN} ký tự, không trùng email. Nên dùng cụm từ dài dễ nhớ.</Hint>
              <FieldError name="next" />
            </div>
            <div>
              <Label htmlFor="confirm" required>
                Nhập lại mật khẩu mới
              </Label>
              <input
                id="confirm"
                name="confirm"
                type="password"
                autoComplete="new-password"
                className={inputCls}
              />
              <FieldError name="confirm" />
            </div>
            <div>
              <SubmitButton>Đổi mật khẩu</SubmitButton>
            </div>
          </ActionForm>
        </Card>
        <Card title="Phiên đăng nhập">
          <p className="mb-3 text-sm text-brown-700">
            Mất điện thoại hoặc nghi lộ mật khẩu? Đăng xuất khỏi mọi thiết bị, kể cả thiết bị này.
          </p>
          <form action={logoutEverywhereAction}>
            <button type="submit" className={btnCls("danger")}>
              Đăng xuất mọi thiết bị
            </button>
          </form>
        </Card>
      </div>
    </>
  );
}
