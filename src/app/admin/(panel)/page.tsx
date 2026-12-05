import type { Metadata } from "next";
import Link from "next/link";
import { ServicePill, StatusPill } from "@/components/admin/labels";
import { btnCls, Card, EmptyState, formatDateTime, Kpi, Notice, PageHeader } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/modules/admin/guard";
import { can } from "@/modules/auth/domain/permissions";
import { listInquiries } from "@/modules/inquiry/server/admin";
import { INQUIRY_SOURCE_LABELS } from "@/modules/inquiry/domain/source";
import { getReportSummary } from "@/modules/report/server";

export const metadata: Metadata = { title: "Tổng quan" };

const RANGES = { "7": 7, "30": 30, "90": 90 } as const;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ ky?: string; "khong-co-quyen"?: string }>;
}) {
  const user = await requireAdminPage({ path: "/admin" });
  const sp = await searchParams;
  const days = RANGES[(sp.ky ?? "30") as keyof typeof RANGES] ?? 30;
  const actor = { id: user.id, role: user.role };
  const canInquiries = can(user.role, "inquiry.view");

  const to = new Date();
  const from = new Date(to.getTime() - days * 86_400_000);
  const [report, latest] = canInquiries
    ? await Promise.all([
        getReportSummary(db, actor, { from, to }),
        listInquiries(db, actor, { pageSize: 6 }),
      ])
    : [null, null];

  return (
    <>
      <PageHeader
        title="Tổng quan"
        description={`Xin chào ${user.name}.`}
        actions={
          canInquiries && (
            <div className="flex gap-1 rounded-sm border border-gray-200 bg-white p-1 text-sm">
              {Object.keys(RANGES).map((k) => (
                <Link
                  key={k}
                  href={`/admin?ky=${k}`}
                  className={btnCls(String(days) === k ? "primary" : "ghost", "min-h-8 px-3")}
                >
                  {k} ngày
                </Link>
              ))}
            </div>
          )
        }
      />
      {sp["khong-co-quyen"] && (
        <div className="mb-4">
          <Notice tone="warning">Bạn không có quyền mở trang vừa chọn.</Notice>
        </div>
      )}
      {report && latest ? (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Kpi accent label="Yêu cầu mới" value={report.newOpen} sub="Đang chờ liên hệ" />
            <Kpi label="Tổng yêu cầu" value={report.total} sub={`${days} ngày`} />
            <Kpi label="Đã xác nhận" value={report.confirmed} sub="Từng đạt “Khách đã xác nhận”" />
            <Kpi label="Hoàn thành" value={report.completed} />
            <Kpi label="Đã hủy" value={report.cancelled} />
            <Kpi
              label="Tỷ lệ chuyển đổi"
              value={`${Math.round(report.conversionRate * 100)}%`}
              sub="Yêu cầu → xác nhận"
            />
          </div>
          <div className="grid gap-5 xl:grid-cols-[2fr_1fr]">
            <Card
              title="Yêu cầu mới nhất"
              actions={
                <Link href="/admin/yeu-cau" className="text-sm font-semibold text-bordeaux-700">
                  Xem tất cả →
                </Link>
              }
              bodyClassName="p-0"
            >
              {latest.rows.length === 0 ? (
                <EmptyState>Chưa có yêu cầu nào.</EmptyState>
              ) : (
                <ul className="divide-y divide-gray-200">
                  {latest.rows.map((r) => (
                    <li key={r.inquiryCode}>
                      <Link
                        href={`/admin/yeu-cau/${r.inquiryCode}`}
                        className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm no-underline hover:bg-cream-50"
                      >
                        <span className="font-mono font-semibold text-bordeaux-800">{r.inquiryCode}</span>
                        <span className="text-gray-500">{formatDateTime(r.createdAt)}</span>
                        <span className="text-brown-900">{r.customerName}</span>
                        <span className="text-brown-700">
                          {r.items.map((i) => `${i.productNameSnapshot} × ${i.quantity}`).join(", ")}
                        </span>
                        <ServicePill serviceType={r.items[0]?.serviceType ?? null} />
                        <span className="ml-auto">
                          <StatusPill status={r.status} />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            {report.full && (
              <Card title="Nguồn khách">
                {report.bySource.length === 0 ? (
                  <EmptyState>Chưa có dữ liệu.</EmptyState>
                ) : (
                  <ul className="grid gap-2 text-sm">
                    {report.bySource.map((s) => (
                      <li key={s.source} className="flex justify-between gap-3">
                        <span>{INQUIRY_SOURCE_LABELS[s.source]}</span>
                        <span className="font-semibold">{s.count}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-4 text-xs text-brown-600">
                  Nguồn lấy từ UTM/referrer lưu cùng yêu cầu (phía máy chủ), không phụ thuộc Google Analytics.
                </p>
              </Card>
            )}
          </div>
        </>
      ) : (
        <Card title="Lối tắt">
          <div className="flex flex-wrap gap-2">
            <Link className={btnCls("outline")} href="/admin/san-pham">
              Sản phẩm
            </Link>
            <Link className={btnCls("outline")} href="/admin/noi-dung">
              Nội dung trang chủ
            </Link>
            <Link className={btnCls("outline")} href="/admin/noi-dung/faq">
              Hỏi đáp
            </Link>
            <Link className={btnCls("outline")} href="/admin/noi-dung/trang">
              Trang & chính sách
            </Link>
          </div>
        </Card>
      )}
    </>
  );
}
