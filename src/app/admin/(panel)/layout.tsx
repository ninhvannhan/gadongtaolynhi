import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminFrame } from "@/components/admin/sidebar";
import { btnCls } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { getSiteContext } from "@/lib/site";
import { LOGIN_PATH } from "@/modules/admin/guard";
import { navFor, ROLE_LABELS } from "@/modules/admin/nav";
import { can } from "@/modules/auth/domain/permissions";
import { getCurrentSession } from "@/modules/auth/server/current-user";
import { logoutAction } from "../actions";

/** Khung Admin. Chỉ phục vụ hiển thị – kiểm tra quyền thật nằm ở từng page/action. */
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const s = await getCurrentSession();
  if (!s) redirect(LOGIN_PATH);
  const { siteName } = await getSiteContext();
  const badges: Record<string, number> = {};
  if (can(s.user.role, "inquiry.view")) {
    badges["/admin/yeu-cau"] = await db.inquiry.count({ where: { status: "NEW" } });
  }
  return (
    <AdminFrame
      nav={navFor(s.user.role)}
      badges={badges}
      siteName={siteName}
      user={{ name: s.user.name, roleLabel: ROLE_LABELS[s.user.role] }}
      footer={
        <div className="grid gap-2">
          <Link href="/admin/tai-khoan" className="text-cream-50/80 no-underline hover:text-white">
            Tài khoản của tôi
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className={btnCls("ghost", "-ml-4 text-cream-50/80 hover:bg-cream-50/5 hover:text-white")}
            >
              Đăng xuất
            </button>
          </form>
        </div>
      }
    >
      {children}
    </AdminFrame>
  );
}
