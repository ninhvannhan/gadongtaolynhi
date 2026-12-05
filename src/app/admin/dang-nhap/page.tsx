import { LogoMark } from "@/components/site/logo-mark";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm, FieldError, SubmitButton } from "@/components/admin/action-form";
import { inputCls, Label } from "@/components/admin/ui";
import { getSiteContext } from "@/lib/site";
import { getCurrentSession } from "@/modules/auth/server/current-user";
import { loginAction } from "../actions";

export const metadata: Metadata = { title: "Đăng nhập" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getCurrentSession()) redirect("/admin");
  const { siteName } = await getSiteContext();
  return (
    <main id="main" className="grid min-h-screen place-items-center bg-[#F6F4F1] px-4 py-10">
      <div className="w-full max-w-[400px] rounded-md border border-gray-200 bg-white p-7 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <LogoMark className="size-12 shrink-0" />
          <div>
            <div className="font-serif text-xl font-semibold text-bordeaux-800">{siteName}</div>
            <div className="text-xs tracking-[0.14em] text-brown-600 uppercase">Quản trị</div>
          </div>
        </div>
        <h1 className="mb-1 text-[1.3rem] font-bold text-brown-900">Đăng nhập</h1>
        <p className="mb-5 text-sm text-brown-600">Dành cho nhân viên được cấp tài khoản.</p>
        <ActionForm action={loginAction} className="grid gap-4">
          <input type="hidden" name="next" value={next ?? "/admin"} />
          <div>
            <Label htmlFor="email">Email</Label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              className={inputCls}
              required
            />
            <FieldError name="email" />
          </div>
          <div>
            <Label htmlFor="password">Mật khẩu</Label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              className={inputCls}
              required
            />
            <FieldError name="password" />
          </div>
          <SubmitButton className="w-full">Đăng nhập</SubmitButton>
        </ActionForm>
        <p className="mt-5 text-xs text-brown-600">
          Không có đăng ký. Tài khoản do chủ kinh doanh hoặc quản trị viên tạo.
        </p>
      </div>
    </main>
  );
}
