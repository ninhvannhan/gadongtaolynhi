import type { Metadata } from "next";
import Link from "next/link";
import { Card, PageHeader, Pill, Table } from "@/components/admin/ui";
import { formatDateTime } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/modules/admin/guard";
import { isLandingSectionKey, parseLandingContent } from "@/modules/content/landing-content";
import { LANDING_SECTION_LABELS } from "@/modules/content/landing-fields";

export const metadata: Metadata = { title: "Nội dung trang chủ" };

export default async function LandingSectionsPage() {
  await requireAdminPage({ permission: "content.edit", path: "/admin/noi-dung" });
  const sections = await db.landingSection.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <>
      <PageHeader
        title="Nội dung trang chủ"
        description="Sửa chữ của từng khối trên trang chủ. Ô để trống → phần đó tự ẩn, không hiện “Đang cập nhật”."
      />
      <Card bodyClassName="p-0">
        <Table>
          <thead>
            <tr>
              <th>Thứ tự</th>
              <th>Khối</th>
              <th>Hiển thị</th>
              <th>Cập nhật</th>
            </tr>
          </thead>
          <tbody>
            {sections.map((s) => {
              const valid = isLandingSectionKey(s.key) && parseLandingContent(s.key, s.content).ok;
              return (
                <tr key={s.key}>
                  <td className="w-20">{s.sortOrder}</td>
                  <td>
                    <Link href={`/admin/noi-dung/muc/${s.key}`} className="font-semibold text-bordeaux-700">
                      {s.title ?? (isLandingSectionKey(s.key) ? LANDING_SECTION_LABELS[s.key] : s.key)}
                    </Link>
                    <div className="text-xs text-gray-500">{s.key}</div>
                    {!valid && (
                      <Pill tone="danger" className="mt-1">
                        Nội dung lỗi cấu trúc – khối đang bị ẩn
                      </Pill>
                    )}
                  </td>
                  <td>{s.isVisible ? <Pill tone="success">Đang bật</Pill> : <Pill>Tắt</Pill>}</td>
                  <td className="text-brown-600">{formatDateTime(s.updatedAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
