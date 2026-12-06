"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, Info, Leaf, LoaderCircle, PackageCheck, Phone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { useForm, useWatch, type FieldErrors, type FieldPath } from "react-hook-form";
import { buttonVariants } from "@/components/ui/button";
import { ImagePlaceholder } from "@/components/site/image-placeholder";
import { getAttribution } from "@/lib/attribution";
import { cn } from "@/lib/cn";
import { formatVnd } from "@/lib/format";
import { track } from "@/lib/tracking";
import { rememberLead, submitInquiry } from "@/modules/inquiry/client/submit-inquiry";
import { SERVICE_TYPE_OPTIONS, SERVICE_TYPE_SHORT_LABELS } from "@/modules/inquiry/domain/butcher-service";
import { BUTCHER_SERVICE_DESCRIPTION, SERVICE_TYPES } from "@/modules/inquiry/domain/service-rules";
import {
  type CreateInquiryData,
  type CreateInquiryInput,
  createInquiryInputSchema,
} from "@/modules/inquiry/schemas";
import type { ProductCode } from "@/modules/product/domain/catalog";
import type { ContactInfo } from "@/components/site/contact";
import { ORDER_INTENT_EVENT, type OrderIntent } from "./order-intent";

export interface FormProduct {
  code: ProductCode;
  slug: string;
  name: string;
  price: number | null;
  priceUnit: string | null;
  minQuantity: number;
  maxQuantity: number;
  supportsButcherService: boolean;
  /** Loại đang bán (D-047). Rỗng = sản phẩm chưa có loại (chỉ gặp ở chế độ xem trước). */
  variants: { id: string; name: string; specification: string | null; price: number }[];
}

/** Một lựa chọn để đặt: một loại, hoặc cả sản phẩm khi chưa có loại. */
interface Choice {
  variantId: string | null;
  name: string | null;
  specification: string | null;
  price: number | null;
}

function choicesOf(p: FormProduct): Choice[] {
  return p.variants.length > 0
    ? p.variants.map((v) => ({
        variantId: v.id,
        name: v.name,
        specification: v.specification,
        price: v.price,
      }))
    : [{ variantId: null, name: null, specification: null, price: p.price }];
}

/** Khóa số lượng: "MÃ|loại|hình thức" (dấu "-" = không có). */
const lineKey = (code: string, variantId: string | null, serviceType: string | null) =>
  `${code}|${variantId ?? "-"}|${serviceType ?? "-"}`;

interface Option {
  code: string;
  name: string;
}

interface InquiryFormProps {
  products: FormProduct[];
  provinces: Option[];
  contact: ContactInfo;
  /** Tên dùng trong câu đồng ý – chưa có tên thương hiệu thì "chúng tôi". */
  consentName: string;
  privacyHref?: string;
}

type Banner = "validation" | "server_error" | "rate_limited" | null;

// ---------------------------------------------------------------- helpers UI
const inputCls =
  "min-h-[50px] w-full rounded-sm border border-gray-300 bg-white px-3.5 py-3 text-base leading-[1.4] text-brown-900 transition-[border-color,box-shadow] placeholder:text-[#A39B92] hover:border-gray-500 focus:border-bordeaux-700 focus:shadow-[0_0_0_3px_var(--color-bordeaux-100)] focus:outline-none aria-invalid:border-error-700 aria-invalid:bg-[#FFFBFA] disabled:cursor-not-allowed disabled:bg-cream-50 disabled:text-gray-500";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-error-700">
      <CircleAlert className="size-4 flex-none" aria-hidden />
      {message}
    </p>
  );
}

function Label({
  htmlFor,
  required,
  children,
}: {
  htmlFor?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className="mb-2 block text-[0.95rem] font-semibold text-brown-900">
      {children}
      {required && (
        <span className="ml-0.5 text-error-700" aria-hidden>
          *
        </span>
      )}
    </label>
  );
}

/** Đếm số trường lỗi (lá) để hiện "Vui lòng kiểm tra lại {n} thông tin". */
function countErrors(errors: FieldErrors): number {
  let n = 0;
  const walk = (e: unknown) => {
    if (!e || typeof e !== "object") return;
    if ("message" in e && typeof (e as { message?: unknown }).message === "string") {
      n++;
      return;
    }
    Object.values(e).forEach(walk);
  };
  walk(errors);
  return n;
}

// ---------------------------------------------------------------- component
export function InquiryForm({ products, provinces, contact, consentName, privacyHref }: InquiryFormProps) {
  const router = useRouter();
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;
  const [banner, setBanner] = useState<Banner>(null);
  /** Sản phẩm vừa được chọn từ nút "Đặt hàng" nơi khác – làm nổi bật để khách tự nhập số lượng/hình thức. */
  const [highlight, setHighlight] = useState<ProductCode | null>(null);
  /** Số lượng theo dòng (khóa lineKey). Bắt đầu từ 0 = chưa chọn. */
  const [qty, setQty] = useState<Record<string, number>>({});
  // Kết quả tải phường/xã gắn với tỉnh đã tải; trạng thái suy ra từ đó (không setState đồng bộ trong effect).
  const [wardsResult, setWardsResult] = useState<{ province: string; list: Option[] | null } | null>(null);
  const started = useRef(false);
  const bannerRef = useRef<HTMLDivElement>(null);

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    setError,
    control,
    formState: { errors, isSubmitting, submitCount },
  } = useForm<CreateInquiryInput, unknown, CreateInquiryData>({
    resolver: zodResolver(createInquiryInputSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: {
      items: [],
      customerName: "",
      phone: "",
      provinceCode: "",
      wardCode: null,
      address: "",
      note: "",
      tracking: {},
      antiSpam: { hp: "", startedAt: 0, turnstileToken: null },
      idempotencyKey: null,
    },
  });

  const provinceCode = useWatch({ control, name: "provinceCode" });

  // Các dòng đã chọn (số lượng > 0), theo thứ tự sản phẩm; gà biếu: Nhận sống trước, Làm thịt hộ sau.
  const lines = useMemo(() => buildLines(products, qty), [products, qty]);

  // Đồng bộ các dòng vào form để Zod kiểm tra và gửi đi.
  useEffect(() => {
    setValue(
      "items",
      lines.map(({ product, choice, quantity, serviceType }) => ({
        productCode: product.code,
        variantId: choice.variantId,
        quantity,
        serviceType,
      })),
      { shouldValidate: submitCount > 0 },
    );
  }, [lines, setValue, submitCount]);

  /**
   * Khách bấm "Đặt hàng" cho một sản phẩm ở nơi khác: chỉ có MỘT lựa chọn và không có hình thức nhận →
   * đặt số lượng tối thiểu nếu chưa chọn. Nhiều loại hoặc gà biếu → chỉ làm nổi bật, KHÔNG chọn thay khách
   * (FR-F02, D-047).
   */
  const preselect = useCallback(
    (code: ProductCode) => {
      const p = products.find((x) => x.code === code);
      if (!p) return;
      const choices = choicesOf(p);
      if (!p.supportsButcherService && choices.length === 1) {
        const key = lineKey(code, choices[0]!.variantId, null);
        setQty((q) => (productTotal(p, q) > 0 ? q : { ...q, [key]: p.minQuantity }));
      }
      setHighlight(code);
      // Đưa khách tới đúng sản phẩm trong bảng chọn (sau khi trình duyệt nhảy tới #dat-hang).
      setTimeout(() => {
        document.getElementById(`${uid}-sp-${code}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
      }, 50);
    },
    [products, uid],
  );

  // Mốc thời gian chống spam + khóa chống gửi trùng (FR-F08, FR-F12).
  useEffect(() => {
    setValue("antiSpam.startedAt", Date.now());
    setValue("idempotencyKey", crypto.randomUUID());
    // Đến từ trang sản phẩm: /?sp=<slug>#dat-hang
    const sp = new URLSearchParams(window.location.search).get("sp");
    const fromSlug = products.find((p) => p.slug === sp);
    if (!fromSlug) return;
    // Sau lần vẽ đầu (tránh lệch hydrate): chọn như khi bấm nút "Đặt hàng" của sản phẩm đó.
    const t = setTimeout(() => preselect(fromSlug.code), 0);
    return () => clearTimeout(t);
  }, [products, setValue, preselect]);

  useEffect(() => {
    function onIntent(e: Event) {
      preselect((e as CustomEvent<OrderIntent>).detail.productCode);
    }
    window.addEventListener(ORDER_INTENT_EVENT, onIntent);
    return () => window.removeEventListener(ORDER_INTENT_EVENT, onIntent);
  }, [preselect]);

  /** Đổi số lượng 1 dòng, giữ TỔNG của sản phẩm trong [min, max] (chia sống/làm thịt hộ tính chung). */
  function changeQty(p: FormProduct, key: string, raw: number) {
    setQty((q) => {
      const current = q[key] ?? 0;
      const others = productTotal(p, q) - current;
      let next = Math.max(0, Math.min(Math.trunc(raw) || 0, p.maxQuantity - others));
      // Từ 0 bấm + → nhảy tới mức tối thiểu; giảm xuống dưới mức tối thiểu → bỏ dòng.
      if (next > 0 && others + next < p.minQuantity) {
        next = next > current ? p.minQuantity - others : 0;
      }
      return { ...q, [key]: next };
    });
  }

  // Phường/xã phụ thuộc tỉnh/thành (ô phường/xã được xóa ở onChange của ô tỉnh).
  const wardsLoaded = !!provinceCode && wardsResult?.province === provinceCode;
  const wards = wardsLoaded ? (wardsResult.list ?? []) : [];
  const wardsState: "idle" | "loading" | "error" = !provinceCode
    ? "idle"
    : !wardsLoaded
      ? "loading"
      : wardsResult.list
        ? "idle"
        : "error";
  useEffect(() => {
    if (!provinceCode) return;
    const ctrl = new AbortController();
    fetch(`/api/locations/provinces/${encodeURIComponent(provinceCode)}/wards`, { signal: ctrl.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Option[]>) : Promise.reject(new Error(String(r.status)))))
      .then((list) => setWardsResult({ province: provinceCode, list }))
      .catch((e: unknown) => {
        if ((e as Error).name !== "AbortError") setWardsResult({ province: provinceCode, list: null });
      });
    return () => ctrl.abort();
  }, [provinceCode]);

  useEffect(() => {
    if (banner === "server_error" || banner === "rate_limited") {
      bannerRef.current?.focus({ preventScroll: true });
      bannerRef.current?.scrollIntoView({ block: "start" });
    }
  }, [banner]);

  function onFirstInteraction() {
    if (started.current) return;
    started.current = true;
    track("form_start", { item_id: lines[0]?.product.code });
  }

  async function onValid(data: CreateInquiryData) {
    setBanner(null);
    const payload: CreateInquiryInput = {
      ...getValues(),
      tracking: getAttribution(),
    };
    const result = await submitInquiry(payload);
    switch (result.kind) {
      case "success": {
        // form_submit CHỈ sau khi server đã lưu (201). Chỉ mã sản phẩm/số lượng – không dữ liệu cá nhân.
        const summary = trackingSummary(data.items);
        track("form_submit", summary);
        rememberLead({
          code: result.inquiryCode,
          itemId: summary.item_id,
          serviceType: summary.service_type,
          quantity: summary.quantity,
          lineCount: summary.line_count,
        });
        router.push(result.redirectTo);
        return;
      }
      case "validation":
        for (const [path, message] of Object.entries(result.fields)) {
          setError(path as FieldPath<CreateInquiryInput>, { type: "server", message });
        }
        setBanner("validation");
        track("form_error", { error_type: "validation" });
        return;
      case "rate_limited":
        setBanner("rate_limited");
        track("form_error", { error_type: "rate_limited" });
        return;
      default:
        setBanner("server_error");
        track("form_error", { error_type: "server" });
    }
  }

  function onInvalid() {
    setBanner("validation");
    track("form_error", { error_type: "validation" });
  }

  // Lỗi theo dòng (items.N.*) → gắn vào đúng ô số lượng của dòng đó.
  const lineErrors: Record<string, string> = {};
  lines.forEach((l, i) => {
    const e = errors.items?.[i];
    const m =
      e?.productCode?.message ?? e?.variantId?.message ?? e?.quantity?.message ?? e?.serviceType?.message;
    if (m) lineErrors[l.key] = m;
  });
  const err = {
    product: errors.items?.message ?? errors.items?.root?.message,
    name: errors.customerName?.message,
    phone: errors.phone?.message,
    province: errors.provinceCode?.message,
    ward: errors.wardCode?.message,
    address: errors.address?.message,
    note: errors.note?.message,
    consent: errors.consent?.message,
  };
  const errorCount = countErrors(errors);
  const totalQty = lines.reduce((s, l) => s + l.quantity, 0);
  const missingPrice = lines.some((l) => l.choice.price === null);
  const subtotal = lines.reduce((s, l) => s + (l.choice.price ?? 0) * l.quantity, 0);

  const contactLinks = (
    <>
      {contact.hotline && (
        <a href={`tel:${contact.hotline.tel}`} data-track="click_phone" data-loc="form_error">
          gọi {contact.hotline.display}
        </a>
      )}
      {contact.hotline && contact.zaloUrl && " / "}
      {contact.zaloUrl && (
        <a
          href={contact.zaloUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-track="click_zalo"
          data-loc="form_error"
        >
          nhắn Zalo
        </a>
      )}
    </>
  );
  const hasDirectContact = !!(contact.hotline || contact.zaloUrl);

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onValid, onInvalid)}
      onFocusCapture={onFirstInteraction}
      aria-label="Thông tin đặt hàng"
    >
      {/* Honeypot: ẩn với người dùng và trình đọc màn hình */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={id("website")}>Website</label>
        <input id={id("website")} type="text" tabIndex={-1} autoComplete="off" {...register("antiSpam.hp")} />
      </div>

      <div
        aria-live="polite"
        ref={bannerRef}
        tabIndex={-1}
        className="scroll-mt-[calc(var(--header-h)+16px)] focus:outline-none"
      >
        {banner === "validation" && errorCount > 0 && (
          <div
            role="alert"
            className="mb-5 flex gap-3 rounded-md border border-[#F0C9C4] bg-error-50 px-5 py-4 text-error-700"
          >
            <CircleAlert className="mt-0.5 size-5 flex-none" aria-hidden />
            <p>
              <strong className="block">Vui lòng kiểm tra lại {errorCount} thông tin</strong>
              Các ô được đánh dấu đỏ bên dưới.
            </p>
          </div>
        )}
        {banner === "server_error" && (
          <div
            role="alert"
            className="mb-5 flex gap-3 rounded-md border border-[#F0C9C4] bg-error-50 px-5 py-4 text-error-700 [&_a]:font-semibold"
          >
            <CircleAlert className="mt-0.5 size-5 flex-none" aria-hidden />
            <p>
              <strong className="block">Chưa gửi được yêu cầu</strong>
              Có lỗi kết nối. Thông tin bạn nhập vẫn được giữ – vui lòng thử lại
              {hasDirectContact ? <>, hoặc {contactLinks} để đặt ngay.</> : "."}
            </p>
          </div>
        )}
        {banner === "rate_limited" && (
          <div
            role="alert"
            className="mb-5 flex gap-3 rounded-md border border-[#F1DDA6] bg-warning-50 px-5 py-4 text-warning-700 [&_a]:font-semibold"
          >
            <CircleAlert className="mt-0.5 size-5 flex-none" aria-hidden />
            <p>
              <strong className="block">Bạn vừa gửi nhiều yêu cầu</strong>
              Vui lòng thử lại sau ít phút
              {hasDirectContact ? <>, hoặc {contactLinks} để được hỗ trợ ngay.</> : "."}
            </p>
          </div>
        )}
      </div>

      {/* ---------------- Sản phẩm: chọn nhiều, mỗi dòng một số lượng (D-047) */}
      <fieldset className="mb-6 min-w-0" aria-describedby={err.product ? id("product-err") : undefined}>
        <legend className="mb-1 block text-[0.95rem] font-semibold text-brown-900">
          Chọn sản phẩm & số lượng{" "}
          <span className="text-error-700" aria-hidden>
            *
          </span>
        </legend>
        <p className="mb-3 text-sm text-brown-600">
          Bấm + ở loại bạn muốn mua. Có thể chọn nhiều sản phẩm, nhiều loại trong một lần gửi.
        </p>
        <div className="grid gap-3">
          {products.map((p) => {
            const total = productTotal(p, qty);
            const highlighted = highlight === p.code && total === 0;
            const choices = choicesOf(p);
            const services = p.supportsButcherService ? SERVICE_TYPES : ([null] as const);
            const keys = choices.flatMap((c) => services.map((t) => lineKey(p.code, c.variantId, t)));
            const hasError = keys.some((k) => lineErrors[k]) || !!err.product;
            const butcherPicked = choices.some(
              (c) => (qty[lineKey(p.code, c.variantId, "BUTCHER")] ?? 0) > 0,
            );
            const minPrice = choices.reduce<number | null>(
              (m, c) => (c.price === null ? m : m === null ? c.price : Math.min(m, c.price)),
              null,
            );
            return (
              <div
                key={p.code}
                id={id(`sp-${p.code}`)}
                className={cn(
                  "min-w-0 scroll-mt-[calc(var(--header-h)+16px)] overflow-hidden rounded-md border bg-white transition-[border-color,box-shadow]",
                  total > 0
                    ? "border-bordeaux-700 shadow-[0_0_0_1px_var(--color-bordeaux-700)]"
                    : "border-gray-300",
                  hasError && total === 0 && "border-error-700",
                  highlighted && "shadow-[0_0_0_3px_var(--color-gold-200)] ring-1 ring-gold-500",
                )}
              >
                <div className="grid grid-cols-[48px_minmax(0,1fr)] items-center gap-3 border-b border-gray-200 bg-cream-50 p-3 sm:grid-cols-[56px_minmax(0,1fr)] sm:p-4">
                  <ImagePlaceholder compact ratio="1 / 1" className="rounded-sm [&_svg]:size-4" label="" />
                  <div className="min-w-0">
                    <p className="text-[1rem] leading-[1.3] font-semibold">{p.name}</p>
                    <p className="text-sm text-brown-600">
                      {minPrice !== null ? (
                        <>
                          {choices.length > 1 && "Từ "}
                          {formatVnd(minPrice)}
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
                  </div>
                </div>

                {highlighted && (
                  <p className="border-b border-gray-200 bg-gold-100/40 px-3 py-2 text-sm text-brown-700 sm:px-4">
                    {p.supportsButcherService
                      ? "Chọn loại, rồi nhập số con nhận gà sống và/hoặc làm thịt hộ miễn phí."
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
                        {c.specification && (
                          <p className="text-[0.88rem] text-brown-600">{c.specification}</p>
                        )}
                        {c.name && c.price !== null && (
                          <p className="mt-0.5 font-serif text-[1.08rem] font-semibold text-bordeaux-700">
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
                      <div key={c.variantId ?? "-"} className={cn("p-3 sm:p-4", picked && "bg-[#FFFCFA]")}>
                        {p.supportsButcherService ? (
                          <>
                            {info}
                            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                              {SERVICE_TYPES.map((t) => {
                                const key = lineKey(p.code, c.variantId, t);
                                const opt = SERVICE_TYPE_OPTIONS[t];
                                const Icon = t === "LIVE" ? Leaf : PackageCheck;
                                return (
                                  <div
                                    key={t}
                                    className={cn(
                                      "@container rounded-sm border bg-white p-2.5",
                                      (qty[key] ?? 0) > 0 ? "border-bordeaux-700" : "border-gray-200",
                                    )}
                                  >
                                    {/* Hẹp (màn 320px): nhãn trên, nút dưới; đủ rộng: cùng một hàng */}
                                    <div className="grid grid-cols-1 items-center gap-2 @[16.5rem]:grid-cols-[minmax(0,1fr)_auto]">
                                      <span className="flex min-w-0 items-center gap-2">
                                        <Icon
                                          className="size-[18px] flex-none text-bordeaux-700"
                                          strokeWidth={1.6}
                                          aria-hidden
                                        />
                                        <span className="text-[0.92rem] leading-[1.25] font-semibold">
                                          {opt.label}
                                          {opt.free && (
                                            <span className="block text-[10.5px] font-bold tracking-[0.04em] text-success-700">
                                              MIỄN PHÍ
                                            </span>
                                          )}
                                        </span>
                                      </span>
                                      <Stepper
                                        id={id(key)}
                                        label={`${label} – ${opt.label}`}
                                        value={qty[key] ?? 0}
                                        unit={null}
                                        invalid={!!lineErrors[key]}
                                        describedBy={lineErrors[key] ? id(`${key}-err`) : undefined}
                                        canInc={total < p.maxQuantity}
                                        onChange={(v) => changeQty(p, key, v)}
                                      />
                                    </div>
                                    <FieldError id={id(`${key}-err`)} message={lineErrors[key]} />
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                              {info}
                              <Stepper
                                id={id(ckeys[0]!)}
                                label={label}
                                value={qty[ckeys[0]!] ?? 0}
                                unit={p.priceUnit}
                                invalid={!!lineErrors[ckeys[0]!]}
                                describedBy={lineErrors[ckeys[0]!] ? id(`${ckeys[0]}-err`) : undefined}
                                canInc={total < p.maxQuantity}
                                onChange={(v) => changeQty(p, ckeys[0]!, v)}
                              />
                            </div>
                            <FieldError id={id(`${ckeys[0]}-err`)} message={lineErrors[ckeys[0]!]} />
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>

                {p.supportsButcherService && (
                  <p
                    className={cn(
                      "border-t px-3 py-2.5 text-[0.82rem] sm:px-4",
                      butcherPicked
                        ? "border-bordeaux-100 bg-bordeaux-50 text-bordeaux-800"
                        : "border-gray-200 bg-cream-50 text-brown-700",
                    )}
                  >
                    <b>Làm thịt hộ miễn phí:</b> {BUTCHER_SERVICE_DESCRIPTION} Mỗi loại có thể chia vài con
                    nhận sống, vài con làm thịt hộ.
                  </p>
                )}
              </div>
            );
          })}
        </div>
        <FieldError id={id("product-err")} message={err.product} />
      </fieldset>

      {/* ---------------- Liên hệ */}
      <div className="grid gap-x-4 sm:grid-cols-2">
        <div className="mb-5">
          <Label htmlFor={id("name")} required>
            Họ tên
          </Label>
          <input
            id={id("name")}
            autoComplete="name"
            placeholder="Nguyễn Văn A"
            aria-invalid={!!err.name}
            aria-describedby={err.name ? id("name-err") : undefined}
            className={inputCls}
            {...register("customerName")}
          />
          <FieldError id={id("name-err")} message={err.name} />
        </div>
        <div className="mb-5">
          <Label htmlFor={id("phone")} required>
            Số điện thoại
          </Label>
          <input
            id={id("phone")}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="09xx xxx xxx"
            aria-invalid={!!err.phone}
            aria-describedby={err.phone ? id("phone-err") : undefined}
            className={inputCls}
            {...register("phone")}
          />
          <FieldError id={id("phone-err")} message={err.phone} />
        </div>
      </div>

      {/* ---------------- Địa chỉ */}
      <div className="grid gap-x-4 sm:grid-cols-2">
        <div className="mb-5">
          <Label htmlFor={id("province")} required>
            Tỉnh/Thành phố
          </Label>
          <select
            id={id("province")}
            autoComplete="address-level1"
            aria-invalid={!!err.province}
            aria-describedby={err.province ? id("province-err") : undefined}
            className={cn(
              inputCls,
              "appearance-none bg-[url(/icons/chevron-down.svg)] bg-[right_12px_center] bg-no-repeat pr-10",
            )}
            {...register("provinceCode", { onChange: () => setValue("wardCode", null) })}
          >
            <option value="">Chọn tỉnh/thành phố</option>
            {provinces.map((p) => (
              <option key={p.code} value={p.code}>
                {p.name}
              </option>
            ))}
          </select>
          <FieldError id={id("province-err")} message={err.province} />
        </div>
        <div className="mb-5">
          <Label htmlFor={id("ward")}>Phường/Xã</Label>
          <select
            id={id("ward")}
            autoComplete="address-level2"
            disabled={!provinceCode || wards.length === 0}
            aria-invalid={!!err.ward}
            aria-describedby={id("ward-hint")}
            className={cn(
              inputCls,
              "appearance-none bg-[url(/icons/chevron-down.svg)] bg-[right_12px_center] bg-no-repeat pr-10",
            )}
            {...register("wardCode", { setValueAs: (v: string) => v || null })}
          >
            <option value="">
              {!provinceCode
                ? "Chọn tỉnh/thành trước"
                : wardsState === "loading"
                  ? "Đang tải…"
                  : wards.length === 0
                    ? "Chưa có danh sách phường/xã"
                    : "Chọn phường/xã"}
            </option>
            {wards.map((w) => (
              <option key={w.code} value={w.code}>
                {w.name}
              </option>
            ))}
          </select>
          <p id={id("ward-hint")} className="mt-1.5 text-sm text-gray-500">
            {wardsState === "error"
              ? "Không tải được danh sách – bạn có thể ghi phường/xã vào địa chỉ chi tiết."
              : provinceCode && wardsState === "idle" && wards.length === 0
                ? "Vui lòng ghi phường/xã trong địa chỉ chi tiết."
                : null}
          </p>
          <FieldError id={id("ward-err")} message={err.ward} />
        </div>
      </div>

      <div className="mb-5">
        <Label htmlFor={id("address")} required>
          Địa chỉ chi tiết
        </Label>
        <input
          id={id("address")}
          autoComplete="street-address"
          placeholder="Số nhà, ngõ, đường, thôn/xóm"
          aria-invalid={!!err.address}
          aria-describedby={err.address ? id("address-err") : undefined}
          className={inputCls}
          {...register("address")}
        />
        <FieldError id={id("address-err")} message={err.address} />
      </div>

      <div className="mb-5">
        <Label htmlFor={id("note")}>Ghi chú</Label>
        <textarea
          id={id("note")}
          rows={3}
          placeholder="Thời gian nhận hàng mong muốn, yêu cầu đóng gói quà biếu…"
          aria-invalid={!!err.note}
          aria-describedby={err.note ? id("note-err") : undefined}
          className={cn(inputCls, "min-h-24 resize-y")}
          {...register("note")}
        />
        <FieldError id={id("note-err")} message={err.note} />
      </div>

      {/* ---------------- Tóm tắt */}
      <div
        className="mt-6 mb-5 grid gap-2 rounded-md border border-gold-200 bg-cream-50 p-4 text-[0.95rem] sm:p-5"
        aria-live="polite"
      >
        <p className="font-semibold text-brown-900">
          Sản phẩm đã chọn{totalQty > 0 && ` (${lines.length} dòng · ${totalQty} sản phẩm)`}
        </p>
        {lines.length === 0 ? (
          <p className="text-brown-600">Chưa chọn sản phẩm.</p>
        ) : (
          <ul className="grid gap-2">
            {lines.map((l) => (
              <li key={l.key} className="flex justify-between gap-3">
                <span className="min-w-0 text-brown-700">
                  {l.product.name}
                  {l.choice.name && <span className="font-semibold"> – {l.choice.name}</span>}
                  {l.serviceType && (
                    <span className="text-brown-600"> · {SERVICE_TYPE_SHORT_LABELS[l.serviceType]}</span>
                  )}
                  <span className="whitespace-nowrap text-brown-600">
                    {" "}
                    × {l.quantity}
                    {l.product.priceUnit && ` ${l.product.priceUnit}`}
                  </span>
                </span>
                <span className="text-right font-semibold whitespace-nowrap">
                  {l.choice.price !== null ? formatVnd(l.choice.price * l.quantity) : "—"}
                </span>
              </li>
            ))}
          </ul>
        )}
        {lines.some((l) => l.serviceType === "BUTCHER") && (
          <SummaryRow label="Phí làm thịt hộ" value={<span className="text-success-700">0đ</span>} />
        )}
        <div className="mt-1 flex justify-between gap-4 border-t border-gold-200 pt-3">
          <span className="text-brown-600">Tạm tính</span>
          <span className="text-right font-serif text-xl font-semibold text-bordeaux-700">
            {lines.length > 0 && !missingPrice ? formatVnd(subtotal) : "—"}
          </span>
        </div>
        {missingPrice && lines.length > 0 && (
          <p className="text-sm text-brown-600">Có sản phẩm chưa niêm yết giá – nhân viên sẽ báo giá.</p>
        )}
        <p className="flex gap-2 text-sm text-brown-700">
          <Info className="mt-0.5 size-[18px] flex-none text-gold-700" aria-hidden />
          <span>
            Chưa gồm phí vận chuyển. Nhân viên sẽ gọi xác nhận giá, phí vận chuyển và khả năng giao.{" "}
            <b>Bạn chưa phải thanh toán.</b>
          </span>
        </p>
      </div>

      {/* ---------------- Đồng ý */}
      <div className="mb-5">
        <label className="grid cursor-pointer grid-cols-[22px_1fr] items-start gap-3 text-sm text-brown-700">
          <input
            type="checkbox"
            aria-invalid={!!err.consent}
            aria-describedby={err.consent ? id("consent-err") : undefined}
            className="mt-px size-5 accent-bordeaux-700"
            {...register("consent")}
          />
          <span>
            Tôi đồng ý để {consentName} sử dụng thông tin trên để liên hệ xác nhận đơn hàng
            {privacyHref ? (
              <>
                , theo{" "}
                <a href={privacyHref} target="_blank" className="font-semibold text-bordeaux-700">
                  Chính sách bảo mật
                </a>
                .
              </>
            ) : (
              "."
            )}
          </span>
        </label>
        <FieldError id={id("consent-err")} message={err.consent} />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        aria-disabled={isSubmitting}
        className={buttonVariants({ size: "lg", block: true })}
      >
        {isSubmitting ? (
          <>
            <LoaderCircle className="animate-spin" aria-hidden />
            Đang gửi…
          </>
        ) : (
          "Gửi yêu cầu đặt hàng"
        )}
      </button>
      <p className="mt-4 text-center text-sm text-brown-600">
        Chúng tôi chỉ dùng số điện thoại để liên hệ về đơn hàng này.
      </p>
      {hasDirectContact && (
        <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-sm text-brown-600 [&_a]:font-semibold [&_a]:text-bordeaux-700">
          <Phone className="size-4" aria-hidden />
          Cần gấp? {contactLinks}
        </p>
      )}
    </form>
  );
}

interface Line {
  key: string;
  product: FormProduct;
  choice: Choice;
  quantity: number;
  serviceType: (typeof SERVICE_TYPES)[number] | null;
}

function buildLines(products: FormProduct[], qty: Record<string, number>): Line[] {
  const out: Line[] = [];
  for (const p of products) {
    const services = p.supportsButcherService ? SERVICE_TYPES : ([null] as const);
    for (const choice of choicesOf(p)) {
      for (const t of services) {
        const key = lineKey(p.code, choice.variantId, t);
        const q = qty[key] ?? 0;
        if (q > 0) out.push({ key, product: p, choice, quantity: q, serviceType: t });
      }
    }
  }
  return out;
}

/** Tổng số lượng mọi dòng của một sản phẩm (mọi loại, mọi hình thức nhận). */
function productTotal(p: FormProduct, qty: Record<string, number>): number {
  const prefix = `${p.code}|`;
  return Object.entries(qty).reduce((s, [k, v]) => (k.startsWith(prefix) ? s + v : s), 0);
}

/** Tham số analytics: chỉ mã sản phẩm, hình thức nhận, số lượng – không dữ liệu cá nhân. */
function trackingSummary(items: CreateInquiryData["items"]) {
  const uniq = (xs: string[]) => [...new Set(xs)].join(",");
  return {
    item_id: uniq(items.map((i) => i.productCode)),
    service_type: uniq(items.map((i) => i.serviceType ?? "none")),
    quantity: items.reduce((s, i) => s + i.quantity, 0),
    line_count: items.length,
  };
}

function Stepper({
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
          invalid ? "border-error-700" : "border-gray-300",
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

function SummaryRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-brown-600">{label}</span>
      <span className="text-right font-semibold">{value}</span>
    </div>
  );
}
