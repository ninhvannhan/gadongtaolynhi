import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionForm, FieldError, SubmitButton } from "@/components/admin/action-form";
import { ServicePill, StatusPill } from "@/components/admin/labels";
import { Card, formatDateTime, Hint, inputCls, Label, Notice, PageHeader, Pill } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { isAppError } from "@/lib/errors";
import { formatVnd } from "@/lib/format";
import { cn } from "@/lib/cn";
import { requireAdminPage } from "@/modules/admin/guard";
import { can } from "@/modules/auth/domain/permissions";
import { BUTCHER_SERVICE_DESCRIPTION } from "@/modules/inquiry/domain/service-rules";
import {
  nextProcessingStage,
  PROCESSING_STAGE_LABELS,
  PROCESSING_STAGES,
  type ProcessingStage,
} from "@/modules/inquiry/domain/processing";
import { INQUIRY_SOURCE_LABELS } from "@/modules/inquiry/domain/source";
import { INQUIRY_STATUS_LABELS } from "@/modules/inquiry/domain/status";
import { getInquiry } from "@/modules/inquiry/server/admin";
import { effectiveShippingCategory } from "@/modules/product/domain/catalog";
import { SHIPPING_CATEGORY_LABELS, SHIPPING_SUPPORT_LABELS } from "@/modules/shipping/server";
import {
  assignAction,
  changeStatusAction,
  deliveryCheckAction,
  noteAction,
  processingAction,
} from "../actions";

type Props = { params: Promise<{ code: string }>; searchParams: Promise<{ "tao-moi"?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Yêu cầu ${(await params).code}` };
}

export default async function InquiryDetailPage({ params, searchParams }: Props) {
  const { code } = await params;
  const user = await requireAdminPage({ permission: "inquiry.view", path: `/admin/yeu-cau/${code}` });
  const actor = { id: user.id, role: user.role };
  const inq = await getInquiry(db, actor, code).catch((e: unknown) => {
    if (isAppError(e) && e.code === "NOT_FOUND") notFound();
    throw e;
  });
  const created = (await searchParams)["tao-moi"];
  const canProcess = can(user.role, "inquiry.process");
  const canAssign = can(user.role, "inquiry.assign");

  const [rules, assignees] = await Promise.all([
    db.shippingRule.findMany({ where: { provinceCode: inq.provinceCode } }),
    canAssign
      ? db.user.findMany({
          where: { isActive: true, role: { in: ["OWNER", "ADMIN", "STAFF"] } },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
  ]);

  const forward = inq.nextStatuses.filter((s) => s !== "CANCELLED");
  const terminal = inq.status === "COMPLETED" || inq.status === "CANCELLED";
  const zaloHref = `https://zalo.me/${inq.phone}`;

  return (
    <>
      <PageHeader
        back={{ href: "/admin/yeu-cau", label: "Yêu cầu đặt hàng" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span className="font-mono">{inq.inquiryCode}</span>
            <StatusPill status={inq.status} />
          </span>
        }
        description={`Tạo lúc ${formatDateTime(inq.createdAt)} · Nguồn: ${INQUIRY_SOURCE_LABELS[inq.source]}`}
      />
      {created && (
        <div className="mb-4">
          <Notice tone="success">Đã tạo yêu cầu {inq.inquiryCode}.</Notice>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[3fr_2fr]">
        <div className="grid content-start gap-5">
          <Card
            title="Khách hàng"
            actions={
              <span className="flex gap-2">
                <a href={`tel:${inq.phone}`} className="text-sm font-semibold text-bordeaux-700">
                  Gọi
                </a>
                <a
                  href={zaloHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-zalo"
                >
                  Zalo
                </a>
              </span>
            }
          >
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-brown-600">Họ tên</dt>
                <dd className="font-semibold">{inq.customerName}</dd>
              </div>
              <div>
                <dt className="text-brown-600">Số điện thoại</dt>
                <dd className="font-semibold">{inq.phone}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-brown-600">Địa chỉ</dt>
                <dd>
                  {[inq.address, inq.wardName, inq.districtName, inq.provinceName].filter(Boolean).join(", ")}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-brown-600">Ghi chú của khách</dt>
                <dd className="whitespace-pre-line">{inq.note ?? "—"}</dd>
              </div>
              {(inq.utmSource || inq.utmCampaign || inq.landingPath) && (
                <div className="sm:col-span-2">
                  <dt className="text-brown-600">Chiến dịch</dt>
                  <dd className="text-brown-700">
                    {[inq.utmSource, inq.utmMedium, inq.utmCampaign].filter(Boolean).join(" / ") || "—"}
                    {inq.landingPath && ` · trang vào: ${inq.landingPath}`}
                  </dd>
                </div>
              )}
            </dl>
          </Card>

          <Card
            title="Sản phẩm"
            actions={<span className="text-xs text-brown-600">Giá chụp lại tại thời điểm gửi</span>}
          >
            <div className="grid gap-4">
              {inq.items.map((item) => {
                const category = effectiveShippingCategory(item.productCode, item.serviceType);
                const rule = rules.find((r) => r.shippingCategory === category);
                return (
                  <div key={item.id} className="grid gap-2 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold">
                        {item.productNameSnapshot}
                        {item.variantNameSnapshot && ` – ${item.variantNameSnapshot}`} × {item.quantity}
                      </span>
                      <ServicePill serviceType={item.serviceType} />
                    </div>
                    <div className="text-brown-700">
                      Đơn giá:{" "}
                      {item.unitPriceSnapshot !== null
                        ? `${formatVnd(Number(item.unitPriceSnapshot))}${item.priceUnitSnapshot ? ` / ${item.priceUnitSnapshot}` : ""}`
                        : "Chưa niêm yết lúc tạo yêu cầu – báo giá khi gọi"}
                    </div>
                    {item.serviceType === "BUTCHER" && (
                      <div className="rounded-sm bg-cream-50 px-3 py-2 text-brown-700">
                        Làm thịt hộ – phí 0đ (cố định). {BUTCHER_SERVICE_DESCRIPTION}
                      </div>
                    )}
                    <div className="text-brown-700">
                      Vận chuyển ({SHIPPING_CATEGORY_LABELS[category]}) tới {inq.provinceName}:{" "}
                      {rule ? (
                        <Pill
                          tone={
                            rule.support === "SUPPORTED"
                              ? "success"
                              : rule.support === "CONTACT"
                                ? "warning"
                                : "danger"
                          }
                        >
                          {SHIPPING_SUPPORT_LABELS[rule.support]}
                        </Pill>
                      ) : (
                        <span className="text-gray-500">chưa thiết lập</span>
                      )}
                      {rule?.note && <span className="ml-1">– {rule.note}</span>}
                    </div>
                  </div>
                );
              })}
              <Hint>
                Gợi ý vận chuyển chỉ để tham khảo khi xác nhận với khách – không tự thay đổi yêu cầu.
              </Hint>
            </div>
          </Card>

          <Card title="Ghi chú nội bộ">
            <ul className="mb-4 grid gap-3 text-sm">
              {inq.notes.length === 0 && <li className="text-brown-600">Chưa có ghi chú.</li>}
              {inq.notes.map((n) => (
                <li key={n.id} className="rounded-sm bg-cream-50 px-3 py-2">
                  <div className="whitespace-pre-line">{n.body}</div>
                  <div className="mt-1 text-xs text-gray-500">
                    {n.author?.name ?? "Hệ thống"} · {formatDateTime(n.createdAt)}
                  </div>
                </li>
              ))}
            </ul>
            {canProcess && (
              <ActionForm action={noteAction} resetOnSuccess className="grid gap-2">
                <input type="hidden" name="code" value={inq.inquiryCode} />
                <Label htmlFor="note-body">Thêm ghi chú</Label>
                <textarea id="note-body" name="body" rows={2} maxLength={2000} className={inputCls} />
                <FieldError name="body" />
                <div>
                  <SubmitButton variant="outline">Lưu ghi chú</SubmitButton>
                </div>
              </ActionForm>
            )}
          </Card>
        </div>

        <div className="grid content-start gap-5">
          <Card title="Xử lý">
            <div className="grid gap-5 text-sm">
              <div>
                <div className="mb-1 text-brown-600">Nhân viên phụ trách</div>
                {canAssign ? (
                  <ActionForm action={assignAction} className="flex gap-2">
                    <input type="hidden" name="code" value={inq.inquiryCode} />
                    <select
                      name="userId"
                      defaultValue={inq.assignedUser?.id ?? ""}
                      className={inputCls}
                      aria-label="Người phụ trách"
                    >
                      <option value="">— Chưa gán —</option>
                      {assignees.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                    <SubmitButton variant="outline">Gán</SubmitButton>
                  </ActionForm>
                ) : (
                  <div className="flex items-center gap-3">
                    <span className="font-semibold">{inq.assignedUser?.name ?? "Chưa có"}</span>
                    {!inq.assignedUser && canProcess && (
                      <ActionForm action={assignAction}>
                        <input type="hidden" name="code" value={inq.inquiryCode} />
                        <input type="hidden" name="userId" value="me" />
                        <SubmitButton variant="outline">Nhận xử lý</SubmitButton>
                      </ActionForm>
                    )}
                  </div>
                )}
              </div>

              <div>
                <div className="mb-1 text-brown-600">Khả năng giao hàng</div>
                {inq.deliveryChecked ? (
                  <div className="text-success-700">
                    ✓ Đã xác nhận – {inq.deliveryChecker?.name ?? "—"},{" "}
                    {formatDateTime(inq.deliveryCheckedAt)}
                  </div>
                ) : canProcess && (inq.status === "NEW" || inq.status === "CONTACTING") ? (
                  <ActionForm action={deliveryCheckAction} className="grid gap-2">
                    <input type="hidden" name="code" value={inq.inquiryCode} />
                    <input
                      name="note"
                      placeholder="Ghi chú (vd: giao trong ngày, phí ship…)"
                      maxLength={1000}
                      className={inputCls}
                      aria-label="Ghi chú khả năng giao"
                    />
                    <div>
                      <SubmitButton variant="outline">Xác nhận giao được</SubmitButton>
                    </div>
                  </ActionForm>
                ) : (
                  <span className="text-gray-500">Chưa xác nhận</span>
                )}
              </div>

              {canProcess && !terminal && (
                <div>
                  <div className="mb-2 text-brown-600">Chuyển trạng thái</div>
                  {forward.length > 0 ? (
                    <ActionForm action={changeStatusAction} className="grid gap-2">
                      <input type="hidden" name="code" value={inq.inquiryCode} />
                      <input type="hidden" name="expectedStatus" value={inq.status} />
                      <input
                        name="note"
                        placeholder="Ghi chú (tùy chọn)"
                        maxLength={1000}
                        className={inputCls}
                        aria-label="Ghi chú chuyển trạng thái"
                      />
                      <div className="flex flex-wrap gap-2">
                        {forward.map((s) => (
                          <SubmitButton key={s} name="toStatus" value={s}>
                            → {INQUIRY_STATUS_LABELS[s]}
                          </SubmitButton>
                        ))}
                      </div>
                    </ActionForm>
                  ) : (
                    <Hint>
                      {inq.status === "CONTACTING" && !inq.deliveryChecked
                        ? "Xác nhận khả năng giao trước khi chuyển “Khách đã xác nhận”."
                        : inq.status === "PROCESSING"
                          ? "“Đang đóng gói” mở khi mọi con gà làm thịt hộ đã hút chân không."
                          : "Chưa có bước tiếp theo hợp lệ."}
                    </Hint>
                  )}
                  <details className="mt-3">
                    <summary className="cursor-pointer text-error-700">Hủy yêu cầu…</summary>
                    <ActionForm
                      action={changeStatusAction}
                      confirm="Hủy yêu cầu này? Không thể mở lại."
                      className="mt-2 grid gap-2"
                    >
                      <input type="hidden" name="code" value={inq.inquiryCode} />
                      <input type="hidden" name="expectedStatus" value={inq.status} />
                      <input type="hidden" name="toStatus" value="CANCELLED" />
                      <Label htmlFor="cancelReason" required>
                        Lý do hủy
                      </Label>
                      <input id="cancelReason" name="cancelReason" maxLength={500} className={inputCls} />
                      <div>
                        <SubmitButton variant="danger">Hủy yêu cầu</SubmitButton>
                      </div>
                    </ActionForm>
                  </details>
                </div>
              )}
              {inq.status === "CANCELLED" && inq.cancelledReason && (
                <Notice tone="neutral">Lý do hủy: {inq.cancelledReason}</Notice>
              )}
            </div>
          </Card>

          {inq.items
            .filter((i) => i.serviceType === "BUTCHER" && i.processing)
            .map((item) => {
              const stage = item.processing!.stage as ProcessingStage;
              const next = nextProcessingStage(stage);
              const idx = PROCESSING_STAGES.indexOf(stage);
              return (
                <Card key={item.id} title={`Sơ chế (làm thịt hộ) · ${item.quantity} con`}>
                  <ol className="mb-4 grid gap-1.5 text-sm">
                    {PROCESSING_STAGES.map((s, i) => (
                      <li
                        key={s}
                        className={cn(
                          "flex items-center gap-2",
                          i <= idx ? "text-success-700" : "text-gray-500",
                        )}
                      >
                        <span
                          className={cn(
                            "grid size-5 place-items-center rounded-full border text-[11px]",
                            i <= idx ? "border-success-700 bg-success-50" : "border-gray-300",
                          )}
                        >
                          {i < idx || (s === "VACUUM_SEALED" && i === idx) ? "✓" : i + 1}
                        </span>
                        {PROCESSING_STAGE_LABELS[s]}
                        {i === idx && <Pill tone="info">Hiện tại</Pill>}
                      </li>
                    ))}
                  </ol>
                  {canProcess && next && inq.status === "PROCESSING" && (
                    <ActionForm action={processingAction}>
                      <input type="hidden" name="code" value={inq.inquiryCode} />
                      <input type="hidden" name="itemId" value={item.id} />
                      <input type="hidden" name="toStage" value={next} />
                      <SubmitButton>Đánh dấu: {PROCESSING_STAGE_LABELS[next]}</SubmitButton>
                    </ActionForm>
                  )}
                  {next && inq.status !== "PROCESSING" && !terminal && (
                    <Hint>
                      Cập nhật sơ chế khi yêu cầu ở trạng thái “{INQUIRY_STATUS_LABELS.PROCESSING}”.
                    </Hint>
                  )}
                  <Hint>Không có bước chế biến, tẩm ướp hay chặt nhỏ.</Hint>
                </Card>
              );
            })}

          <Card title="Lịch sử">
            <ol className="grid gap-3 text-sm">
              {[...inq.statusHistories].reverse().map((h) => (
                <li key={h.id} className="border-l-2 border-gold-300 pl-3">
                  <div className="font-semibold">
                    {h.fromStatus ? `${INQUIRY_STATUS_LABELS[h.fromStatus]} → ` : ""}
                    {INQUIRY_STATUS_LABELS[h.toStatus]}
                  </div>
                  <div className="text-xs text-gray-500">
                    {h.actor?.name ?? "Khách / hệ thống"} · {formatDateTime(h.createdAt)}
                  </div>
                  {h.note && <div className="mt-0.5 text-brown-700">“{h.note}”</div>}
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}
