import type { Metadata } from "next";
import {
  Card,
  EmptyState,
  formatDateTime,
  inputCls,
  Label,
  PageHeader,
  Pagination,
  Table,
  btnCls,
} from "@/components/admin/ui";
import { db } from "@/lib/db";
import { actorFromRequest, requireAdminPage } from "@/modules/admin/guard";
import { listAuditLogs } from "@/modules/report/server";

export const metadata: Metadata = { title: "Nhật ký" };

const ENTITY_LABELS: Record<string, string> = {
  inquiry: "Yêu cầu",
  product: "Sản phẩm",
  landing_section: "Trang chủ",
  faq: "FAQ",
  page: "Trang",
  seo_metadata: "SEO",
  redirect: "Chuyển hướng",
  site_setting: "Cài đặt",
  shipping_rule: "Vận chuyển",
  user: "Người dùng",
  inquiry_item: "Sơ chế",
};

function short(v: unknown): string {
  if (v === null || v === undefined) return "";
  const s = JSON.stringify(v);
  return s.length > 240 ? `${s.slice(0, 240)}…` : s;
}

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireAdminPage({ permission: "audit.view", path: "/admin/nhat-ky" });
  const sp = await searchParams;
  const entityType = sp.entityType && sp.entityType in ENTITY_LABELS ? sp.entityType : undefined;
  const action = sp.action?.slice(0, 60) || undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const result = await listAuditLogs(db, await actorFromRequest(user), { entityType, action, page });
  const href = (p: number) => {
    const q = new URLSearchParams();
    if (entityType) q.set("entityType", entityType);
    if (action) q.set("action", action);
    q.set("page", String(p));
    return `/admin/nhat-ky?${q}`;
  };

  return (
    <>
      <PageHeader
        title="Nhật ký"
        description="Ai đã làm gì, lúc nào. Nhật ký chỉ được thêm, không sửa/xóa."
      />
      <Card bodyClassName="p-0">
        <form className="flex flex-wrap items-end gap-3 border-b border-gray-200 p-4" method="get">
          <div>
            <Label htmlFor="entityType">Đối tượng</Label>
            <select id="entityType" name="entityType" defaultValue={entityType ?? ""} className={inputCls}>
              <option value="">Tất cả</option>
              {Object.entries(ENTITY_LABELS)

                .map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <Label htmlFor="action">Hành động bắt đầu bằng</Label>
            <input
              id="action"
              name="action"
              defaultValue={action ?? ""}
              placeholder="vd: inquiry."
              className={inputCls}
            />
          </div>
          <button type="submit" className={btnCls("outline")}>
            Lọc
          </button>
        </form>
        {result.rows.length === 0 ? (
          <EmptyState>Không có bản ghi.</EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Người thực hiện</th>
                <th>Hành động</th>
                <th>Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap">{formatDateTime(r.createdAt)}</td>
                  <td>{r.actor?.name ?? "Hệ thống"}</td>
                  <td>
                    <div className="font-mono text-xs">{r.action}</div>
                    <div className="text-xs text-brown-600">
                      {ENTITY_LABELS[r.entityType] ?? r.entityType}
                      {r.entityId ? ` · ${r.entityId}` : ""}
                    </div>
                  </td>
                  <td className="max-w-[420px] font-mono text-xs break-all text-brown-700">
                    {r.before !== null && <div>Trước: {short(r.before)}</div>}
                    {r.after !== null && <div>Sau: {short(r.after)}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination page={result.page} pageSize={result.pageSize} total={result.total} href={href} />
      </Card>
    </>
  );
}
