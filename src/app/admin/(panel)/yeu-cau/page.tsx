import type { Metadata } from "next";
import Link from "next/link";
import { ServicePill, StatusPill } from "@/components/admin/labels";
import {
  btnCls,
  Card,
  EmptyState,
  formatDateTime,
  inputCls,
  PageHeader,
  Pagination,
  Table,
} from "@/components/admin/ui";
import { db } from "@/lib/db";
import { cn } from "@/lib/cn";
import { requireAdminPage } from "@/modules/admin/guard";
import { can } from "@/modules/auth/domain/permissions";
import { SERVICE_TYPE_SHORT_LABELS } from "@/modules/inquiry/domain/butcher-service";
import { INQUIRY_SOURCE_LABELS, INQUIRY_SOURCES } from "@/modules/inquiry/domain/source";
import { INQUIRY_STATUS_LABELS, INQUIRY_STATUSES } from "@/modules/inquiry/domain/status";
import {
  countInquiriesByStatus,
  listInquiries,
  listInquiriesInputSchema,
} from "@/modules/inquiry/server/admin";
import { PRODUCT_CATALOG } from "@/modules/product/domain/catalog";

export const metadata: Metadata = { title: "Yêu cầu đặt hàng" };

type SP = Record<string, string | undefined>;

export default async function InquiriesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireAdminPage({ permission: "inquiry.view", path: "/admin/yeu-cau" });
  const sp = await searchParams;
  const actor = { id: user.id, role: user.role };
  const parsed = listInquiriesInputSchema.safeParse({
    status: sp.status || undefined,
    productCode: sp.productCode || undefined,
    serviceType: sp.serviceType || undefined,
    source: sp.source || undefined,
    assignedUserId: sp.assignedUserId === "me" ? user.id : sp.assignedUserId || undefined,
    q: sp.q || undefined,
    page: sp.page || 1,
  });
  const filter = parsed.success ? parsed.data : { page: 1, pageSize: 20 };
  const [result, counts] = await Promise.all([
    listInquiries(db, actor, filter),
    countInquiriesByStatus(db, actor),
  ]);
  const total = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);

  const qs = (over: SP) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...over })) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/admin/yeu-cau?${s}` : "/admin/yeu-cau";
  };
  const exportQs = new URLSearchParams(
    Object.entries(sp).filter((e): e is [string, string] => !!e[1] && e[0] !== "page"),
  ).toString();

  return (
    <>
      <PageHeader
        title="Yêu cầu đặt hàng"
        description={`${result.total} yêu cầu khớp bộ lọc`}
        actions={
          <>
            {can(user.role, "inquiry.create_manual") && (
              <Link href="/admin/yeu-cau/tao-moi" className={btnCls("primary")}>
                Tạo yêu cầu (điện thoại/Zalo)
              </Link>
            )}
            {can(user.role, "inquiry.export") && (
              <a
                href={`/api/admin/inquiries/export${exportQs ? `?${exportQs}` : ""}`}
                className={btnCls("outline")}
              >
                Xuất CSV
              </a>
            )}
          </>
        }
      />

      <nav className="mb-3 flex gap-1 overflow-x-auto pb-1 text-sm" aria-label="Lọc theo trạng thái">
        {[
          { key: "", label: "Tất cả", n: total },
          ...INQUIRY_STATUSES.map((s) => ({ key: s, label: INQUIRY_STATUS_LABELS[s], n: counts[s] ?? 0 })),
        ].map((t) => (
          <Link
            key={t.key || "all"}
            href={qs({ status: t.key, page: undefined })}
            aria-current={(sp.status ?? "") === t.key ? "page" : undefined}
            className={cn(
              "rounded-full border px-3 py-1.5 whitespace-nowrap no-underline",
              (sp.status ?? "") === t.key
                ? "border-bordeaux-700 bg-bordeaux-700 text-white"
                : "border-gray-200 bg-white text-brown-700 hover:bg-cream-50",
            )}
          >
            {t.label} <span className="opacity-70">{t.n}</span>
          </Link>
        ))}
      </nav>

      <form
        method="get"
        className="mb-4 grid gap-2 rounded-md border border-gray-200 bg-white p-3 md:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto]"
      >
        {sp.status && <input type="hidden" name="status" value={sp.status} />}
        <input
          name="q"
          defaultValue={sp.q}
          placeholder="Mã, tên khách, SĐT…"
          className={inputCls}
          aria-label="Tìm kiếm"
        />
        <select
          name="productCode"
          defaultValue={sp.productCode ?? ""}
          className={inputCls}
          aria-label="Sản phẩm"
        >
          <option value="">Mọi sản phẩm</option>
          {PRODUCT_CATALOG.map((p) => (
            <option key={p.code} value={p.code}>
              {p.defaultName}
            </option>
          ))}
        </select>
        <select
          name="serviceType"
          defaultValue={sp.serviceType ?? ""}
          className={inputCls}
          aria-label="Hình thức nhận"
        >
          <option value="">Mọi hình thức</option>
          <option value="LIVE">{SERVICE_TYPE_SHORT_LABELS.LIVE}</option>
          <option value="BUTCHER">{SERVICE_TYPE_SHORT_LABELS.BUTCHER}</option>
        </select>
        <select name="source" defaultValue={sp.source ?? ""} className={inputCls} aria-label="Nguồn">
          <option value="">Mọi nguồn</option>
          {INQUIRY_SOURCES.map((s) => (
            <option key={s} value={s}>
              {INQUIRY_SOURCE_LABELS[s]}
            </option>
          ))}
        </select>
        <select
          name="assignedUserId"
          defaultValue={sp.assignedUserId ?? ""}
          className={inputCls}
          aria-label="Phụ trách"
        >
          <option value="">Mọi người</option>
          <option value="me">Của tôi</option>
        </select>
        <button type="submit" className={btnCls("outline")}>
          Lọc
        </button>
      </form>

      <Card bodyClassName="p-0">
        {result.rows.length === 0 ? (
          <EmptyState>Không có yêu cầu nào khớp bộ lọc.</EmptyState>
        ) : (
          <>
            <div className="hidden md:block">
              <Table>
                <thead>
                  <tr>
                    <th>Mã / Thời gian</th>
                    <th>Khách hàng</th>
                    <th>Sản phẩm</th>
                    <th>Hình thức</th>
                    <th>Khu vực</th>
                    <th>Nguồn</th>
                    <th>Phụ trách</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((r) => (
                    <tr key={r.inquiryCode} className="hover:bg-cream-50">
                      <td>
                        <Link
                          href={`/admin/yeu-cau/${r.inquiryCode}`}
                          className="font-mono font-semibold text-bordeaux-800"
                        >
                          {r.inquiryCode}
                        </Link>
                        <div className="text-xs text-gray-500">{formatDateTime(r.createdAt)}</div>
                      </td>
                      <td>
                        {r.customerName}
                        <div className="text-xs text-brown-600">{r.phone}</div>
                      </td>
                      <td>{r.items.map((i) => `${i.productNameSnapshot} × ${i.quantity}`).join(", ")}</td>
                      <td>
                        <ServicePill serviceType={r.items[0]?.serviceType ?? null} />
                      </td>
                      <td>{r.provinceName}</td>
                      <td>{INQUIRY_SOURCE_LABELS[r.source]}</td>
                      <td>{r.assignedUser?.name ?? "—"}</td>
                      <td>
                        <StatusPill status={r.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
            <ul className="divide-y divide-gray-200 md:hidden">
              {result.rows.map((r) => (
                <li key={r.inquiryCode}>
                  <Link
                    href={`/admin/yeu-cau/${r.inquiryCode}`}
                    className="block px-4 py-3 text-sm no-underline"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-bordeaux-800">{r.inquiryCode}</span>
                      <StatusPill status={r.status} />
                    </div>
                    <div className="mt-1 text-brown-900">
                      {r.customerName} · {r.phone}
                    </div>
                    <div className="text-brown-700">
                      {r.items.map((i) => `${i.productNameSnapshot} × ${i.quantity}`).join(", ")}
                      {r.items[0]?.serviceType &&
                        ` · ${SERVICE_TYPE_SHORT_LABELS[r.items[0].serviceType]}`} · {r.provinceName}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
        <Pagination
          page={result.page}
          pageSize={result.pageSize}
          total={result.total}
          href={(p) => qs({ page: String(p) })}
        />
      </Card>
    </>
  );
}
