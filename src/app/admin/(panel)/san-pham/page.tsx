import type { Metadata } from "next";
import Link from "next/link";
import { Card, Notice, PageHeader, Pill, Table } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { formatVnd } from "@/lib/format";
import { requireAdminPage } from "@/modules/admin/guard";

export const metadata: Metadata = { title: "Sản phẩm" };

/** D-012: cố định 4 sản phẩm – chỉ sửa, không thêm/xóa. */
export default async function ProductsPage() {
  await requireAdminPage({ permission: ["content.edit", "product.edit_price"], path: "/admin/san-pham" });
  const products = await db.product.findMany({
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      priceUnit: true,
      isPublished: true,
      supportsButcherService: true,
      storageInfo: true,
      storageInfoConfirmed: true,
      updatedAt: true,
      _count: { select: { variants: { where: { isActive: true } } } },
    },
  });
  return (
    <>
      <PageHeader
        title="Sản phẩm"
        description="Danh mục cố định 4 sản phẩm. Sản phẩm chỉ hiển thị công khai khi có ít nhất một loại đang bán và được bật hiển thị."
      />
      <Card bodyClassName="p-0">
        <Table>
          <thead>
            <tr>
              <th>Sản phẩm</th>
              <th>Giá</th>
              <th>Trạng thái</th>
              <th>Bảo quản</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link href={`/admin/san-pham/${p.id}`} className="font-semibold text-bordeaux-700">
                    {p.name}
                  </Link>
                  <div className="text-xs text-gray-500">/san-pham/{p.slug}</div>
                  {p.supportsButcherService && (
                    <div className="mt-1 text-xs text-brown-600">Có lựa chọn làm thịt hộ miễn phí</div>
                  )}
                </td>
                <td>
                  {p.price ? (
                    <>
                      Từ {formatVnd(p.price)}
                      {p.priceUnit ? `/${p.priceUnit}` : ""}
                      <div className="text-xs text-gray-500">{p._count.variants} loại đang bán</div>
                    </>
                  ) : (
                    <Pill tone="warning">Chưa có loại/giá</Pill>
                  )}
                </td>
                <td>{p.isPublished ? <Pill tone="success">Đang hiển thị</Pill> : <Pill>Ẩn</Pill>}</td>
                <td>
                  {!p.storageInfo ? (
                    <Pill>Chưa nhập</Pill>
                  ) : p.storageInfoConfirmed ? (
                    <Pill tone="success">Chủ đã xác nhận</Pill>
                  ) : (
                    <Pill tone="warning">Chờ chủ xác nhận</Pill>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
      <div className="mt-4">
        <Notice>
          Ảnh sản phẩm: thư viện ảnh (tải lên S3) chưa bật vì đang chờ quyết định lưu trữ (D-021). Hiện trang
          công khai dùng ảnh minh họa đã ghi nhãn.
        </Notice>
      </div>
    </>
  );
}
