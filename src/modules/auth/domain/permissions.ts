/**
 * RBAC cơ bản (docs/security-backup.md §2). Ma trận cố định trong code, có unit test.
 */
export const ROLES = ["OWNER", "ADMIN", "STAFF", "EDITOR"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "inquiry.view",
  "inquiry.process",
  "inquiry.assign",
  "inquiry.self_assign",
  "inquiry.export",
  "inquiry.create_manual",
  "product.edit_price",
  "content.edit",
  "content.publish_owner_confirmed",
  "settings.edit",
  "shipping.edit",
  "seo.redirects",
  "user.manage",
  "report.view_full",
  "report.view_basic",
  "audit.view",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const MATRIX: Record<Role, readonly Permission[]> = {
  OWNER: PERMISSIONS,
  ADMIN: PERMISSIONS.filter((p) => p !== "content.publish_owner_confirmed"),
  STAFF: [
    "inquiry.view",
    "inquiry.process",
    "inquiry.self_assign",
    "inquiry.create_manual",
    "report.view_basic",
  ],
  EDITOR: ["content.edit"],
};

export function can(role: Role, permission: Permission): boolean {
  return MATRIX[role].includes(permission);
}

/** ADMIN không được sửa/khóa tài khoản OWNER; không ai tự hạ quyền OWNER cuối cùng (kiểm tra ở service). */
export function canManageUser(actor: Role, target: Role): boolean {
  if (!can(actor, "user.manage")) return false;
  if (target === "OWNER") return actor === "OWNER";
  return true;
}
