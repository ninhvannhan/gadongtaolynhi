import type { Metadata } from "next";
import { ActionForm, FieldError, SubmitButton } from "@/components/admin/action-form";
import { CheckboxField, TextField } from "@/components/admin/fields";
import { Card, formatDateTime, Hint, inputCls, Label, PageHeader, Pill } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { actorFromRequest, requireAdminPage } from "@/modules/admin/guard";
import { ROLE_LABELS } from "@/modules/admin/nav";
import { canManageUser, ROLES, type Role } from "@/modules/auth/domain/permissions";
import { PASSWORD_MIN } from "@/modules/auth/domain/policy";
import { listUsers } from "@/modules/auth/server/user-admin";
import { createUserAction, resetPasswordAction, updateUserAction } from "./actions";

export const metadata: Metadata = { title: "Người dùng" };

function RoleSelect({ id, value, roles }: { id: string; value?: Role; roles: Role[] }) {
  return (
    <div>
      <Label htmlFor={id}>Vai trò</Label>
      <select id={id} name="role" defaultValue={value ?? "STAFF"} className={inputCls}>
        {roles.map((r) => (
          <option key={r} value={r}>
            {ROLE_LABELS[r]}
          </option>
        ))}
      </select>
      <FieldError name="role" />
    </div>
  );
}

export default async function UsersPage() {
  const me = await requireAdminPage({ permission: "user.manage", path: "/admin/nguoi-dung" });
  const users = await listUsers(db, await actorFromRequest(me));
  const assignable = ROLES.filter((r) => canManageUser(me.role, r));
  const now = new Date();

  return (
    <>
      <PageHeader
        title="Người dùng"
        description="Tài khoản quản trị. Quản trị viên không sửa được tài khoản Chủ kinh doanh; luôn còn ít nhất một Chủ kinh doanh đang hoạt động."
      />
      <div className="grid gap-5">
        <Card title="Danh sách" bodyClassName="grid gap-3">
          {users.map((u) => {
            const manageable = canManageUser(me.role, u.role) && u.id !== me.id;
            return (
              <details key={u.id} className="rounded-sm border border-gray-200 p-4 [&[open]>summary]:mb-4">
                <summary className="flex cursor-pointer flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold text-brown-900">{u.name}</span>
                  <span className="text-brown-600">{u.email}</span>
                  <Pill tone="brand">{ROLE_LABELS[u.role]}</Pill>
                  {!u.isActive && <Pill tone="danger">Đã khóa</Pill>}
                  {u.lockedUntil && u.lockedUntil > now && (
                    <Pill tone="warning">Tạm khóa do sai mật khẩu</Pill>
                  )}
                  {u.mustChangePassword && <Pill tone="warning">Chưa đổi mật khẩu tạm</Pill>}
                  {u.id === me.id && <Pill>Bạn</Pill>}
                </summary>
                <p className="mb-4 text-sm text-brown-600">
                  Đăng nhập gần nhất: {formatDateTime(u.lastLoginAt)} · Tạo lúc {formatDateTime(u.createdAt)}
                </p>
                {manageable ? (
                  <div className="grid gap-5">
                    <ActionForm action={updateUserAction} className="grid gap-4 sm:grid-cols-2">
                      <input type="hidden" name="id" value={u.id} />
                      <TextField name="name" label="Họ tên" maxLength={80} defaultValue={u.name} />
                      <RoleSelect id={`r-${u.id}`} value={u.role} roles={assignable} />
                      <CheckboxField
                        name="isActive"
                        label="Đang hoạt động"
                        defaultChecked={u.isActive}
                        hint="Bỏ chọn để khóa tài khoản; đổi vai trò/khóa sẽ đăng xuất người dùng."
                        className="sm:col-span-2"
                      />
                      <div>
                        <SubmitButton>Lưu</SubmitButton>
                      </div>
                    </ActionForm>
                    <ActionForm
                      action={resetPasswordAction}
                      confirm="Đặt mật khẩu tạm mới? Người dùng sẽ bị đăng xuất khỏi mọi thiết bị."
                      resetOnSuccess
                      className="grid gap-3 border-t border-gray-200 pt-4 sm:grid-cols-[1fr_auto] sm:items-end"
                    >
                      <input type="hidden" name="id" value={u.id} />
                      <TextField
                        name="password"
                        label="Đặt mật khẩu tạm mới"
                        hint={`Tối thiểu ${PASSWORD_MIN} ký tự. Người dùng phải đổi khi đăng nhập.`}
                      />
                      <SubmitButton variant="outline">Đặt lại mật khẩu</SubmitButton>
                    </ActionForm>
                  </div>
                ) : (
                  <Hint>
                    {u.id === me.id
                      ? "Đổi thông tin của bạn ở trang Tài khoản."
                      : "Bạn không có quyền sửa tài khoản này."}
                  </Hint>
                )}
              </details>
            );
          })}
        </Card>
        <Card title="Thêm người dùng">
          <ActionForm action={createUserAction} resetOnSuccess className="grid gap-4 sm:grid-cols-2">
            <TextField name="name" label="Họ tên" required maxLength={80} />
            <TextField name="email" label="Email" required type="email" maxLength={254} />
            <RoleSelect id="r-new" roles={assignable} />
            <TextField
              name="password"
              label="Mật khẩu tạm"
              required
              hint={`Tối thiểu ${PASSWORD_MIN} ký tự; gửi cho người dùng qua kênh riêng.`}
            />
            <div className="sm:col-span-2">
              <SubmitButton>Tạo tài khoản</SubmitButton>
            </div>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
