import { can, type Permission, type Role } from "@/modules/auth/domain/permissions";

export interface AdminNavItem {
  href: string;
  label: string;
  section?: string;
  any?: Permission[];
}

export const ADMIN_NAV: AdminNavItem[] = [
  { href: "/admin", label: "Tổng quan" },
  { href: "/admin/yeu-cau", label: "Yêu cầu đặt hàng", any: ["inquiry.view"] },
  {
    href: "/admin/san-pham",
    label: "Sản phẩm",
    section: "Nội dung",
    any: ["content.edit", "product.edit_price"],
  },
  { href: "/admin/noi-dung", label: "Nội dung trang chủ", section: "Nội dung", any: ["content.edit"] },
  { href: "/admin/noi-dung/faq", label: "Hỏi đáp (FAQ)", section: "Nội dung", any: ["content.edit"] },
  { href: "/admin/noi-dung/trang", label: "Trang & chính sách", section: "Nội dung", any: ["content.edit"] },
  {
    href: "/admin/seo",
    label: "SEO & chuyển hướng",
    section: "Nội dung",
    any: ["content.edit", "seo.redirects"],
  },
  { href: "/admin/van-chuyen", label: "Vùng giao hàng", section: "Vận hành", any: ["inquiry.view"] },
  {
    href: "/admin/bao-cao",
    label: "Báo cáo",
    section: "Vận hành",
    any: ["report.view_full", "report.view_basic"],
  },
  { href: "/admin/nguoi-dung", label: "Người dùng", section: "Hệ thống", any: ["user.manage"] },
  { href: "/admin/cai-dat", label: "Cài đặt", section: "Hệ thống", any: ["settings.edit"] },
  { href: "/admin/nhat-ky", label: "Nhật ký", section: "Hệ thống", any: ["audit.view"] },
];

export function navFor(role: Role): AdminNavItem[] {
  return ADMIN_NAV.filter((i) => !i.any || i.any.some((p) => can(role, p)));
}

export const ROLE_LABELS: Record<Role, string> = {
  OWNER: "Chủ kinh doanh",
  ADMIN: "Quản trị",
  STAFF: "Nhân viên",
  EDITOR: "Biên tập",
};
