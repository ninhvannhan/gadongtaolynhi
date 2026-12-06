import type { Metadata } from "next";
import Link from "next/link";
import { StatusPill } from "@/components/admin/labels";
import {
  btnCls,
  Card,
  EmptyState,
  inputCls,
  Kpi,
  Label,
  Notice,
  PageHeader,
  Table,
} from "@/components/admin/ui";
import { db } from "@/lib/db";
import { actorFromRequest, requireAdminPage } from "@/modules/admin/guard";
import { SERVICE_TYPE_SHORT_LABELS } from "@/modules/inquiry/domain/butcher-service";
import { INQUIRY_SOURCE_LABELS } from "@/modules/inquiry/domain/source";
import { getProductDefinition } from "@/modules/product/domain/catalog";
import { getReportSummary } from "@/modules/report/server";

export const metadata: Metadata = { title: "Báo cáo" };

const DAY = 86_400_000;
const TZ_OFFSET = 7 * 3_600_000; // Asia/Ho_Chi_Minh, không có giờ mùa hè

/** "2026-12-05" → 00:00 giờ Việt Nam của ngày đó. */
function vnDate(s: string | undefined): Date | null {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const t = Date.parse(`${s}T00:00:00Z`);
  return Number.isNaN(t) ? null : new Date(t - TZ_OFFSET);
}
const ymd = (d: Date) => new Date(d.getTime() + TZ_OFFSET).toISOString().slice(0, 10);
const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 1000) / 10}%` : "—");

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireAdminPage({
    permission: ["report.view_full", "report.view_basic"],
    path: "/admin/bao-cao",
  });
  const sp = await searchParams;
  const today = vnDate(ymd(new Date()))!;
  let from = vnDate(sp.from) ?? new Date(today.getTime() - 29 * DAY);
  let toDay = vnDate(sp.to) ?? today;
  if (toDay < from) [from, toDay] = [toDay, from];
  if (toDay.getTime() - from.getTime() > 366 * DAY) from = new Date(toDay.getTime() - 366 * DAY);
  const to = new Date(toDay.getTime() + DAY); // hết ngày "đến"

  const r = await getReportSummary(db, await actorFromRequest(user), { from, to });
  const preset = (days: number) =>
    `/admin/bao-cao?from=${ymd(new Date(today.getTime() - (days - 1) * DAY))}&to=${ymd(today)}`;

  return (
    <>
      <PageHeader
        title="Báo cáo"
        description="Tính theo yêu cầu được tạo trong kỳ. “Đã xác nhận” = từng được khách xác nhận, kể cả sau đó hủy."
      />
      <Card className="mb-5" bodyClassName="flex flex-wrap items-end gap-3 p-4">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <div>
            <Label htmlFor="from">Từ ngày</Label>
            <input id="from" name="from" type="date" defaultValue={ymd(from)} className={inputCls} />
          </div>
          <div>
            <Label htmlFor="to">Đến ngày</Label>
            <input id="to" name="to" type="date" defaultValue={ymd(toDay)} className={inputCls} />
          </div>
          <button type="submit" className={btnCls("outline")}>
            Xem
          </button>
        </form>
        <div className="flex flex-wrap gap-2">
          {[7, 30, 90].map((d) => (
            <Link key={d} href={preset(d)} className={btnCls("ghost")}>
              {d} ngày
            </Link>
          ))}
        </div>
      </Card>

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Kpi label="Yêu cầu trong kỳ" value={r.total} accent />
        <Kpi label="Đã xác nhận" value={r.confirmed} sub={`Tỷ lệ ${pct(r.confirmed, r.total)}`} />
        <Kpi label="Hoàn tất" value={r.completed} />
        <Kpi label="Đã hủy" value={r.cancelled} />
        <Kpi label="Đang chờ liên hệ" value={r.newOpen} sub="Tất cả thời điểm" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Theo trạng thái hiện tại" bodyClassName="p-0">
          {r.byStatus.length === 0 ? (
            <EmptyState>Không có yêu cầu trong kỳ.</EmptyState>
          ) : (
            <Table>
              <tbody>
                {r.byStatus.map((s) => (
                  <tr key={s.status}>
                    <td>
                      <StatusPill status={s.status} />
                    </td>
                    <td className="text-right font-semibold">{s.count}</td>
                    <td className="w-20 text-right text-brown-600">{pct(s.count, r.total)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        {r.full ? (
          <>
            <Card title="Theo nguồn" bodyClassName="p-0">
              {r.bySource.length === 0 ? (
                <EmptyState>Không có dữ liệu.</EmptyState>
              ) : (
                <Table>
                  <tbody>
                    {r.bySource.map((s) => (
                      <tr key={s.source}>
                        <td>{INQUIRY_SOURCE_LABELS[s.source]}</td>
                        <td className="text-right font-semibold">{s.count}</td>
                        <td className="w-20 text-right text-brown-600">{pct(s.count, r.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card>
            <Card title="Theo sản phẩm & loại" bodyClassName="p-0">
              {r.byProduct.length === 0 ? (
                <EmptyState>Không có dữ liệu.</EmptyState>
              ) : (
                <Table>
                  <thead>
                    <tr>
                      <th>Sản phẩm</th>
                      <th className="text-right">Số yêu cầu</th>
                      <th className="text-right">Tổng SL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.byProduct.map((p) => (
                      <tr key={`${p.productCode}:${p.variantName}:${p.serviceType}`}>
                        <td>
                          {getProductDefinition(p.productCode).defaultName}
                          {p.variantName && <span className="font-semibold"> – {p.variantName}</span>}
                          {p.serviceType && (
                            <span className="text-brown-600">
                              {" "}
                              · {SERVICE_TYPE_SHORT_LABELS[p.serviceType]}
                            </span>
                          )}
                        </td>
                        <td className="text-right font-semibold">{p.inquiries}</td>
                        <td className="text-right">{p.quantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card>
            <Card title="Theo chiến dịch (UTM)" bodyClassName="p-0">
              {r.byCampaign.length === 0 ? (
                <EmptyState>Chưa có yêu cầu gắn chiến dịch.</EmptyState>
              ) : (
                <Table>
                  <tbody>
                    {r.byCampaign.map((c) => (
                      <tr key={`${c.source}:${c.campaign}`}>
                        <td>
                          {c.campaign}
                          <div className="text-xs text-gray-500">{c.source ?? "(không rõ nguồn)"}</div>
                        </td>
                        <td className="text-right font-semibold">{c.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card>
          </>
        ) : (
          <Notice>Báo cáo theo nguồn, sản phẩm và chiến dịch dành cho Chủ kinh doanh/Quản trị.</Notice>
        )}
      </div>
    </>
  );
}
