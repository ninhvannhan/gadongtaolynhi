import type { Metadata } from "next";
import Link from "next/link";
import { Card, formatDateTime, Notice, PageHeader, Pill, Table } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/modules/admin/guard";
import { isPagePublic } from "@/modules/content/publication";

export const metadata: Metadata = { title: "Trang & chính sách" };

export default async function PagesAdminPage() {
  await requireAdminPage({ permission: "content.edit", path: "/admin/noi-dung/trang" });
  const pages = await db.page.findMany({ orderBy: { slug: "asc" } });
  return (
    <>
      <PageHeader
        title="Trang & chính sách"
        description="Các trang cố định (giới thiệu, chính sách…). Trang về nguồn gốc, bảo quản, pháp lý chỉ hiển thị khi chủ kinh doanh xác nhận."
      />
      <Card bodyClassName="p-0">
        <Table>
          <thead>
            <tr>
              <th>Trang</th>
              <th>Trạng thái</th>
              <th>Công khai</th>
              <th>Cập nhật</th>
            </tr>
          </thead>
          <tbody>
            {pages.map((p) => {
              const visible = isPagePublic(p);
              return (
                <tr key={p.id}>
                  <td>
                    <Link
                      href={`/admin/noi-dung/trang/${p.slug}`}
                      className="font-semibold text-bordeaux-700"
                    >
                      {p.title}
                    </Link>
                    <div className="text-xs text-gray-500">/{p.slug}</div>
                  </td>
                  <td>
                    {p.status === "PUBLISHED" ? <Pill tone="success">Xuất bản</Pill> : <Pill>Nháp</Pill>}
                    {p.requiresOwnerConfirmation && (
                      <div className="mt-1">
                        {p.ownerConfirmedAt ? (
                          <Pill tone="success">Chủ đã xác nhận</Pill>
                        ) : (
                          <Pill tone="warning">Chờ chủ xác nhận</Pill>
                        )}
                      </div>
                    )}
                  </td>
                  <td>{visible ? <Pill tone="success">Đang hiện</Pill> : <Pill>Ẩn</Pill>}</td>
                  <td className="text-brown-600">{formatDateTime(p.updatedAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </Card>
      <div className="mt-4">
        <Notice>Danh sách trang cố định theo seed; thêm trang mới cần được duyệt trước (chưa bật).</Notice>
      </div>
    </>
  );
}
