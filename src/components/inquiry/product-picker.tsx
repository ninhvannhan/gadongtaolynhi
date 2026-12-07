"use client";

/**
 * Bảng giá kiêm bảng chọn (D-047, mockup design/bang-gia-dat-hang.html): mỗi loại một nút ± ngay trên
 * bảng giá; gà biếu mỗi loại 1 ô số lượng + ô tích "Làm thịt hộ miễn phí" (không tích = nhận gà sống).
 * Trạng thái dùng chung qua order-store (giữ khi chuyển trang).
 */
import { ArrowRight, CircleAlert, Info } from "lucide-react";
import { useCallback, useEffect, useMemo, type ReactNode } from "react";
import { ImagePlaceholder } from "@/components/site/image-placeholder";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatVnd } from "@/lib/format";
import { SERVICE_TYPE_SHORT_LABELS } from "@/modules/inquiry/domain/butcher-service";
import { BUTCHER_SERVICE_DESCRIPTION } from "@/modules/inquiry/domain/service-rules";
import type { ProductCode } from "@/modules/product/domain/catalog";
import {
  buildLines,
  choicesOf,
  clampQty,
  type FormProduct,
  lineKey,
  linesTotal,
  pickerAnchor,
  productTotal,
  servicesOf,
} from "./order-model";
import { ORDER_INTENT_EVENT, type OrderIntent } from "./order-intent";
import { orderStore, useOrderState } from "./order-store";

// ---------------------------------------------------------------- dùng chung

function LineError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-error-700">
      <CircleAlert className="size-4 flex-none" aria-hidden />
      {message}
    </p>
  );
}

export function Stepper({
  id,
  label,
  value,
  unit,
  invalid,
  describedBy,
  canInc,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  unit: string | null;
  invalid: boolean;
  describedBy?: string;
  canInc: boolean;
  onChange: (v: number) => void;
}) {
  const btn =
    "grid h-full w-11 cursor-pointer place-items-center text-xl text-bordeaux-700 hover:bg-cream-100 disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <span className="flex flex-none items-center gap-2">
      <span
        className={cn(
          "inline-flex h-11 items-center rounded-sm border bg-white",
          invalid ? "border-error-700" : value > 0 ? "border-bordeaux-700" : "border-gray-300",
        )}
      >
        <button
          type="button"
          className={btn}
          onClick={() => onChange(value - 1)}
          disabled={value <= 0}
          aria-label={`Giảm số lượng ${label}`}
        >
          −
        </button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={0}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          onFocus={(e) => e.target.select()}
          aria-label={`Số lượng ${label}`}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className="h-full w-12 border-x border-gray-200 bg-transparent text-center text-[1.02rem] font-semibold [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button
          type="button"
          className={btn}
          onClick={() => onChange(value + 1)}
          disabled={!canInc}
          aria-label={`Tăng số lượng ${label}`}
        >
          +
        </button>
      </span>
      {unit && <span className="w-9 text-sm text-brown-600">{unit}</span>}
    </span>
  );
}

/**
 * Đồng bộ cho trang có bảng chọn: tính tóm tắt cho thanh dưới màn hình; nhận nút "Đặt hàng" nơi khác
 * (data-order, ?sp=slug) → làm nổi bật + cuộn tới sản phẩm. Chỉ 1 lựa chọn & không có hình thức nhận
 * → đặt sẵn số lượng tối thiểu; nhiều loại / gà biếu → chỉ làm nổi bật (FR-F02).
 */
export function useOrderSync(products: FormProduct[]) {
  const { qty } = useOrderState();
  const lines = useMemo(() => buildLines(products, qty), [products, qty]);

  useEffect(() => {
    const t = linesTotal(lines);
    orderStore.setSummary(
      lines.length
        ? { lineCount: lines.length, quantity: t.quantity, subtotal: t.missingPrice ? null : t.subtotal }
        : null,
    );
  }, [lines]);
  useEffect(() => () => orderStore.setSummary(null), []);

  // Bỏ lựa chọn cũ không còn hợp lệ (loại đã ẩn/ngừng bán, sản phẩm thôi hiển thị) – lưu từ lần ghé trước.
  // Nếu không bỏ, "Đã chọn N", giới hạn tối đa và nút "Đặt hàng" sẽ tính cả dòng không còn hiện.
  useEffect(() => {
    if (products.length === 0) return;
    const valid = new Set(
      products.flatMap((p) =>
        choicesOf(p).flatMap((c) => servicesOf(p).map((t) => lineKey(p.code, c.variantId, t))),
      ),
    );
    const stale = Object.keys(qty).filter((k) => !valid.has(k));
    if (stale.length) orderStore.setMany(Object.fromEntries(stale.map((k) => [k, 0])));
  }, [products, qty]);

  const preselect = useCallback(
    (code: ProductCode, scroll: boolean) => {
      const p = products.find((x) => x.code === code);
      if (!p) return;
      const choices = choicesOf(p);
      const current = productTotal(p, qty);
      if (!p.supportsButcherService && choices.length === 1 && current === 0) {
        orderStore.setQty(lineKey(code, choices[0]!.variantId, null), p.minQuantity);
      }
      orderStore.setHighlight(code);
      if (scroll) {
        setTimeout(() => {
          document.getElementById(pickerAnchor(code))?.scrollIntoView({ block: "start", behavior: "smooth" });
        }, 50);
      }
    },
    [products, qty],
  );

  useEffect(() => {
    function onIntent(e: Event) {
      const { productCode } = (e as CustomEvent<OrderIntent>).detail;
      preselect(productCode, true);
    }
    window.addEventListener(ORDER_INTENT_EVENT, onIntent);
    return () => window.removeEventListener(ORDER_INTENT_EVENT, onIntent);
  }, [preselect]);

  // Đến từ trang khác: /?sp=<slug>#… → làm nổi bật sản phẩm đó (chạy 1 lần).
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search).get("sp");
    const p = products.find((x) => x.slug === sp);
    if (!p) return;
    const t = setTimeout(() => orderStore.setHighlight(p.code), 0);
    return () => clearTimeout(t);
  }, [products]);

  return lines;
}

// ---------------------------------------------------------------- bảng chọn

export function ProductPicker({
  products,
  detailLinks = true,
  showHeader = true,
}: {
  products: FormProduct[];
  /** Hiện link "Xem chi tiết" ở đầu mỗi sản phẩm (trang chủ). */
  detailLinks?: boolean;
  /** Ẩn đầu nhóm (ảnh, tên, giá "Từ") khi trang đã có sẵn – trang chi tiết sản phẩm. */
  showHeader?: boolean;
}) {
  const { qty, highlight, lineErrors, butcherPref } = useOrderState();
  const change = (p: FormProduct, key: string, v: number) => orderStore.setQty(key, clampQty(p, qty, key, v));

  /** Gà biếu: một số lượng cho cả loại, đặt vào dòng Nhận sống hoặc Làm thịt hộ theo ô tích. */
  function butcherRow(p: FormProduct, variantId: string | null) {
    const liveKey = lineKey(p.code, variantId, "LIVE");
    const butKey = lineKey(p.code, variantId, "BUTCHER");
    const prefKey = `${p.code}|${variantId ?? "-"}`;
    const count = (qty[liveKey] ?? 0) + (qty[butKey] ?? 0);
    const checked = (qty[butKey] ?? 0) > 0 || (count === 0 && !!butcherPref[prefKey]);
    const activeKey = checked ? butKey : liveKey;
    return {
      prefKey,
      count,
      checked,
      error: lineErrors[butKey] ?? lineErrors[liveKey],
      setCount(v: number) {
        const rest = { ...qty };
        delete rest[liveKey];
        delete rest[butKey];
        orderStore.setMany({ [liveKey]: 0, [butKey]: 0, [activeKey]: clampQty(p, rest, activeKey, v) });
      },
      setChecked(on: boolean) {
        orderStore.setButcherPref(prefKey, on);
        if (count > 0) orderStore.setMany({ [liveKey]: 0, [butKey]: 0, [on ? butKey : liveKey]: count });
      },
    };
  }

  return (
    <div className="grid gap-4">
      {products.map((p) => {
        const total = productTotal(p, qty);
        const highlighted = highlight === p.code && total === 0;
        const choices = choicesOf(p);
        const services = servicesOf(p);
        const butcherPicked = choices.some((c) => (qty[lineKey(p.code, c.variantId, "BUTCHER")] ?? 0) > 0);
        const priced = choices.filter((c) => c.price !== null).map((c) => c.price!);
        const minPrice = priced.length ? Math.min(...priced) : null;
        return (
          <article
            key={p.code}
            id={pickerAnchor(p.code)}
            aria-label={p.name}
            className={cn(
              "min-w-0 scroll-mt-[calc(var(--header-h)+64px)] overflow-hidden rounded-lg border bg-white transition-[border-color,box-shadow]",
              total > 0
                ? "border-bordeaux-700 shadow-[0_0_0_1px_var(--color-bordeaux-700)]"
                : "border-gray-200",
              highlighted && "shadow-[0_0_0_3px_var(--color-gold-200)] ring-1 ring-gold-500",
            )}
          >
            <header
              hidden={!showHeader}
              className="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3 border-b border-gray-200 bg-cream-50 p-3 sm:grid-cols-[88px_minmax(0,1fr)] sm:gap-4 sm:p-4"
            >
              <ImagePlaceholder
                compact
                ratio="1 / 1"
                className="rounded-sm"
                label={`Ảnh ${p.name} – sẽ cập nhật`}
              />
              <div className="min-w-0">
                <h3 className="text-[1.15rem] leading-[1.25] sm:text-[1.3rem]">{p.name}</h3>
                <p className="mt-1 text-sm text-brown-600">
                  {minPrice !== null ? (
                    <>
                      {choices.length > 1 && "Từ "}
                      <b className="font-serif text-[1.05rem] text-bordeaux-700">{formatVnd(minPrice)}</b>
                      {p.priceUnit && ` / ${p.priceUnit}`}
                    </>
                  ) : (
                    "Chưa có giá (xem trước)"
                  )}
                  {total > 0 && (
                    <b className="text-bordeaux-700">
                      {" "}
                      · Đã chọn {total}
                      {p.priceUnit && ` ${p.priceUnit}`}
                    </b>
                  )}
                </p>
                {detailLinks && (
                  <a
                    href={`/san-pham/${p.slug}`}
                    className="-my-1.5 inline-flex min-h-10 items-center text-sm font-semibold text-bordeaux-700"
                  >
                    Xem chi tiết →
                  </a>
                )}
              </div>
            </header>

            {highlighted && (
              <p className="border-b border-gray-200 bg-gold-100/40 px-3 py-2 text-sm text-brown-700 sm:px-4">
                {p.supportsButcherService
                  ? 'Chọn loại và số con; tích "Làm thịt hộ" nếu muốn làm thịt hộ miễn phí.'
                  : "Chọn loại và số lượng bạn muốn."}
              </p>
            )}

            <div className="divide-y divide-gray-200">
              {choices.map((c) => {
                const ckeys = services.map((t) => lineKey(p.code, c.variantId, t));
                const picked = ckeys.some((k) => (qty[k] ?? 0) > 0);
                const label = c.name ? `${p.name} – ${c.name}` : p.name;
                const info = (
                  <div className="min-w-0">
                    {c.name && <p className="leading-[1.3] font-semibold text-brown-900">{c.name}</p>}
                    {c.specification && <p className="text-[0.9rem] text-brown-600">{c.specification}</p>}
                    {c.name && c.price !== null && (
                      <p className="mt-0.5 font-serif text-[1.12rem] font-semibold text-bordeaux-700">
                        {formatVnd(c.price)}
                        {p.priceUnit && (
                          <span className="font-sans text-[0.82rem] font-normal text-brown-600">
                            {" "}
                            / {p.priceUnit}
                          </span>
                        )}
                      </p>
                    )}
                    {!c.name && <p className="text-sm text-brown-600">Số lượng</p>}
                  </div>
                );
                return (
                  <div key={c.variantId ?? "-"} className={cn("p-3 sm:p-4", picked && "bg-bordeaux-50/50")}>
                    {p.supportsButcherService ? (
                      (() => {
                        const r = butcherRow(p, c.variantId);
                        const sid = `qty-${r.prefKey}`;
                        return (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                              {info}
                              <Stepper
                                id={sid}
                                label={label}
                                value={r.count}
                                unit={p.priceUnit}
                                invalid={!!r.error}
                                describedBy={r.error ? `${sid}-err` : undefined}
                                canInc={total < p.maxQuantity}
                                onChange={r.setCount}
                              />
                            </div>
                            <label
                              className={cn(
                                "mt-2.5 flex min-h-11 cursor-pointer items-center gap-3 rounded-sm border px-3 py-2",
                                r.checked ? "border-bordeaux-700 bg-white" : "border-gray-200 bg-white",
                              )}
                            >
                              <input
                                type="checkbox"
                                checked={r.checked}
                                onChange={(e) => r.setChecked(e.target.checked)}
                                className="size-5 flex-none accent-bordeaux-700"
                                aria-label={`Làm thịt hộ miễn phí – ${label}`}
                              />
                              <span className="min-w-0 text-[0.92rem] leading-[1.3]">
                                <b className="font-semibold text-brown-900">Làm thịt hộ</b>{" "}
                                <span className="text-[11px] font-bold tracking-[0.04em] text-success-700">
                                  MIỄN PHÍ
                                </span>
                                <span className="block text-[0.82rem] text-brown-600">
                                  {r.checked
                                    ? "Làm sạch, hút chân không nguyên con"
                                    : "Không tích = nhận gà sống"}
                                </span>
                              </span>
                            </label>
                            <LineError id={`${sid}-err`} message={r.error} />
                          </>
                        );
                      })()
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                          {info}
                          <Stepper
                            id={`qty-${ckeys[0]}`}
                            label={label}
                            value={qty[ckeys[0]!] ?? 0}
                            unit={p.priceUnit}
                            invalid={!!lineErrors[ckeys[0]!]}
                            describedBy={lineErrors[ckeys[0]!] ? `qty-${ckeys[0]}-err` : undefined}
                            canInc={total < p.maxQuantity}
                            onChange={(v) => change(p, ckeys[0]!, v)}
                          />
                        </div>
                        <LineError id={`qty-${ckeys[0]}-err`} message={lineErrors[ckeys[0]!]} />
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {p.supportsButcherService ? (
              <p
                className={cn(
                  "border-t px-3 py-2.5 text-[0.85rem] sm:px-4",
                  butcherPicked
                    ? "border-bordeaux-100 bg-bordeaux-50 text-bordeaux-800"
                    : "border-gray-200 bg-cream-50 text-brown-700",
                )}
              >
                <b>Làm thịt hộ miễn phí:</b> {BUTCHER_SERVICE_DESCRIPTION}
              </p>
            ) : (
              p.priceUnit === "kg" && (
                <p className="border-t border-gray-200 bg-cream-50 px-3 py-2.5 text-[0.85rem] text-brown-700 sm:px-4">
                  Đặt theo kg chẵn (1 kg, 2 kg…).
                </p>
              )
            )}
          </article>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- tóm tắt

export function OrderSummaryCard({
  products,
  mode,
  contactSlot,
  orderHref = "#dat-hang",
  editHref = "#san-pham",
}: {
  products: FormProduct[];
  orderHref?: string;
  /** Chế độ "form": link tới bảng chọn để sửa; null = bảng chọn nằm ngay trên (không cần link). */
  editHref?: string | null;
  /** "picker": cạnh bảng giá (có nút Bỏ + nút Đặt hàng) · "form": trong form (có link sửa). */
  mode: "picker" | "form";
  contactSlot?: ReactNode;
}) {
  const { qty, lineErrors } = useOrderState();
  const lines = useMemo(() => buildLines(products, qty), [products, qty]);
  const { subtotal, missingPrice, quantity } = linesTotal(lines);

  return (
    <div
      className="grid gap-3 rounded-lg border border-gold-200 bg-white p-4 text-[0.95rem] sm:p-5"
      aria-live="polite"
    >
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-serif text-[1.2rem] font-semibold text-brown-900">Sản phẩm đã chọn</p>
        {mode === "form" && editHref && lines.length > 0 && (
          <a href={editHref} className="text-sm font-semibold text-bordeaux-700">
            Sửa
          </a>
        )}
      </div>
      {lines.length === 0 ? (
        <p className="text-brown-600">
          Chưa chọn sản phẩm.{" "}
          {mode === "form" && editHref ? (
            <a
              href={editHref}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "mt-2 flex w-fit max-w-full text-center leading-snug whitespace-normal",
              )}
            >
              Chọn sản phẩm ở bảng giá ↑
            </a>
          ) : mode === "form" ? (
            "Chọn ở bảng phía trên."
          ) : (
            <>
              Bấm <b>+</b> ở loại bạn muốn mua.
            </>
          )}
        </p>
      ) : (
        <ul className="grid gap-2">
          {lines.map((l) => (
            <li
              key={l.key}
              className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 border-b border-gray-200 pb-2 last:border-0 last:pb-0"
            >
              <span className="min-w-0 text-brown-800">
                <span className="font-semibold">
                  {l.product.name}
                  {l.choice.name && ` – ${l.choice.name}`}
                </span>
                <span className="block text-sm text-brown-600">
                  {l.quantity}
                  {l.product.priceUnit && ` ${l.product.priceUnit}`}
                  {l.choice.price !== null && ` × ${formatVnd(l.choice.price)}`}
                  {l.serviceType && ` · ${SERVICE_TYPE_SHORT_LABELS[l.serviceType]}`}
                  {l.serviceType === "BUTCHER" && (
                    <span className="font-semibold text-success-700"> (0đ)</span>
                  )}
                </span>
                {mode === "form" && lineErrors[l.key] && (
                  <span className="block text-sm font-medium text-error-700">{lineErrors[l.key]}</span>
                )}
                {mode === "picker" && (
                  <button
                    type="button"
                    onClick={() => orderStore.setQty(l.key, 0)}
                    className="cursor-pointer text-xs text-error-700 underline"
                    aria-label={`Bỏ ${l.product.name}${l.choice.name ? ` – ${l.choice.name}` : ""}`}
                  >
                    Bỏ
                  </button>
                )}
              </span>
              <span className="text-right font-semibold whitespace-nowrap">
                {l.choice.price !== null ? formatVnd(l.choice.price * l.quantity) : "—"}
              </span>
            </li>
          ))}
        </ul>
      )}
      {lines.length > 0 && (
        <>
          <div className="flex items-baseline justify-between gap-4 border-t border-gold-200 pt-3">
            <span className="text-brown-600">
              Tạm tính <span className="text-sm">({quantity} sản phẩm)</span>
            </span>
            <span className="text-right font-serif text-[1.5rem] font-semibold text-bordeaux-700">
              {missingPrice ? "—" : formatVnd(subtotal)}
            </span>
          </div>
          {missingPrice && (
            <p className="text-sm text-brown-600">Có sản phẩm chưa niêm yết giá – nhân viên sẽ báo giá.</p>
          )}
          <p className="flex gap-2 text-sm text-brown-700">
            <Info className="mt-0.5 size-[18px] flex-none text-gold-700" aria-hidden />
            <span>
              Chưa gồm phí vận chuyển. Nhân viên sẽ gọi xác nhận lại. <b>Bạn chưa phải thanh toán.</b>
            </span>
          </p>
          {mode === "picker" && (
            <a
              href={orderHref}
              data-track="click_order"
              data-loc="picker_summary"
              className={buttonVariants({ block: true })}
            >
              Đặt hàng <ArrowRight aria-hidden />
            </a>
          )}
        </>
      )}
      {contactSlot}
    </div>
  );
}
