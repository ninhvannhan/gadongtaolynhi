"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, Info, Leaf, LoaderCircle, PackageCheck, Phone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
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
}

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

const radioCardCls =
  "relative grid cursor-pointer items-center gap-3 rounded-md border border-gray-300 bg-white p-3 transition-[border-color,box-shadow,background] hover:border-gold-500 has-checked:border-bordeaux-700 has-checked:bg-[#FFFCFA] has-checked:shadow-[0_0_0_1px_var(--color-bordeaux-700)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold-500";

function RadioDot() {
  return (
    <span
      aria-hidden
      className="grid size-[22px] place-items-center rounded-full border-2 border-gray-300 group-has-checked:border-bordeaux-700 after:size-2.5 after:rounded-full after:content-[''] group-has-checked:after:bg-bordeaux-700"
    />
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
  const [highlightService, setHighlightService] = useState(false);
  // Kết quả tải phường/xã gắn với tỉnh đã tải; trạng thái suy ra từ đó (không setState đồng bộ trong effect).
  const [wardsResult, setWardsResult] = useState<{ province: string; list: Option[] | null } | null>(null);
  const started = useRef(false);
  const serviceRef = useRef<HTMLFieldSetElement>(null);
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
      items: [{ productCode: undefined, quantity: 1, serviceType: null }],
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

  const productCode = useWatch({ control, name: "items.0.productCode" });
  const serviceType = useWatch({ control, name: "items.0.serviceType" });
  const quantityRaw = useWatch({ control, name: "items.0.quantity" });
  const provinceCode = useWatch({ control, name: "provinceCode" });
  const product = useMemo(() => products.find((p) => p.code === productCode), [products, productCode]);
  const quantity = Math.max(1, Math.trunc(Number(quantityRaw)) || 1);

  // Mốc thời gian chống spam + khóa chống gửi trùng (FR-F08, FR-F12).
  useEffect(() => {
    setValue("antiSpam.startedAt", Date.now());
    setValue("idempotencyKey", crypto.randomUUID());
    // Chọn sẵn sản phẩm khi đến từ trang sản phẩm: /?sp=<slug>#dat-hang
    const sp = new URLSearchParams(window.location.search).get("sp");
    const fromSlug = products.find((p) => p.slug === sp);
    if (fromSlug) setValue("items.0.productCode", fromSlug.code);
  }, [products, setValue]);

  // Nút "Đặt hàng" ở nơi khác trên trang → chỉ chọn sẵn sản phẩm, KHÔNG chọn sẵn hình thức nhận.
  useEffect(() => {
    function onIntent(e: Event) {
      const intent = (e as CustomEvent<OrderIntent>).detail;
      if (!products.some((p) => p.code === intent.productCode)) return;
      setValue("items.0.productCode", intent.productCode, { shouldValidate: submitCount > 0 });
      setHighlightService(intent.highlightService);
    }
    window.addEventListener(ORDER_INTENT_EVENT, onIntent);
    return () => window.removeEventListener(ORDER_INTENT_EVENT, onIntent);
  }, [products, setValue, submitCount]);

  // Đổi sản phẩm: bỏ hình thức nhận nếu sản phẩm mới không có; giữ số lượng trong giới hạn.
  useEffect(() => {
    if (!product) return;
    if (!product.supportsButcherService && getValues("items.0.serviceType") != null) {
      setValue("items.0.serviceType", null);
    }
    const q = Number(getValues("items.0.quantity")) || 1;
    const clamped = Math.min(product.maxQuantity, Math.max(product.minQuantity, q));
    if (clamped !== q) setValue("items.0.quantity", clamped);
  }, [product, getValues, setValue]);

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

  // Chỉ làm nổi bật nhóm "Hình thức nhận" cho tới khi khách tự chọn.
  const showServiceHighlight = highlightService && !serviceType;

  useEffect(() => {
    if (banner === "server_error" || banner === "rate_limited") {
      bannerRef.current?.focus({ preventScroll: true });
      bannerRef.current?.scrollIntoView({ block: "start" });
    }
  }, [banner]);

  function onFirstInteraction() {
    if (started.current) return;
    started.current = true;
    track("form_start", { item_id: getValues("items.0.productCode") });
  }

  function stepQuantity(delta: number) {
    const min = product?.minQuantity ?? 1;
    const max = product?.maxQuantity ?? 999;
    const next = Math.min(max, Math.max(min, quantity + delta));
    setValue("items.0.quantity", next, { shouldValidate: submitCount > 0 });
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
        const item = data.items[0]!;
        // form_submit CHỈ sau khi server đã lưu (201).
        track("form_submit", {
          item_id: item.productCode,
          service_type: item.serviceType ?? "none",
          quantity: item.quantity,
        });
        rememberLead({
          code: result.inquiryCode,
          itemId: item.productCode,
          serviceType: item.serviceType ?? "none",
          quantity: item.quantity,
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

  const err = {
    product: errors.items?.[0]?.productCode?.message ?? errors.items?.message ?? errors.items?.root?.message,
    service: errors.items?.[0]?.serviceType?.message,
    quantity: errors.items?.[0]?.quantity?.message,
    name: errors.customerName?.message,
    phone: errors.phone?.message,
    province: errors.provinceCode?.message,
    ward: errors.wardCode?.message,
    address: errors.address?.message,
    note: errors.note?.message,
    consent: errors.consent?.message,
  };
  const errorCount = countErrors(errors);
  const showService = !!product?.supportsButcherService;
  const unitPrice = product?.price ?? null;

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

      {/* ---------------- Sản phẩm */}
      <fieldset className="mb-6 min-w-0" aria-describedby={err.product ? id("product-err") : undefined}>
        <legend id={id("product-legend")} className="mb-2 block text-[0.95rem] font-semibold text-brown-900">
          Sản phẩm{" "}
          <span className="text-error-700" aria-hidden>
            *
          </span>
        </legend>
        <div
          role="radiogroup"
          aria-labelledby={id("product-legend")}
          aria-invalid={!!err.product}
          className="grid gap-3 sm:grid-cols-2"
        >
          {products.map((p) => (
            <label
              key={p.code}
              className={cn(
                radioCardCls,
                "group grid-cols-[56px_1fr_22px]",
                err.product && "border-error-700",
              )}
            >
              <input
                type="radio"
                value={p.code}
                className="peer absolute opacity-0"
                {...register("items.0.productCode")}
              />
              <ImagePlaceholder compact ratio="1 / 1" className="rounded-sm [&_svg]:size-4" label="" />
              <span>
                <span className="block text-[0.97rem] leading-[1.3] font-semibold">{p.name}</span>
                <span className="text-sm text-brown-600">
                  {p.price !== null ? (
                    <>
                      {formatVnd(p.price)}
                      {p.priceUnit && ` / ${p.priceUnit}`}
                    </>
                  ) : (
                    "Chưa có giá (xem trước)"
                  )}
                </span>
              </span>
              <RadioDot />
            </label>
          ))}
        </div>
        <FieldError id={id("product-err")} message={err.product} />
      </fieldset>

      {/* ---------------- Hình thức nhận (chỉ Gà biếu sống, không chọn sẵn – FR-F02) */}
      {showService && (
        <fieldset
          ref={serviceRef}
          className={cn(
            "mb-6 min-w-0 rounded-md transition-shadow",
            showServiceHighlight &&
              "shadow-[0_0_0_3px_var(--color-gold-200)] ring-1 ring-gold-500 ring-offset-8 ring-offset-white",
          )}
          aria-describedby={err.service ? id("service-err") : undefined}
        >
          <legend
            id={id("service-legend")}
            className="mb-2 block text-[0.95rem] font-semibold text-brown-900"
          >
            Hình thức nhận{" "}
            <span className="text-error-700" aria-hidden>
              *
            </span>
          </legend>
          {showServiceHighlight && (
            <p className="mb-3 text-sm text-brown-700">
              Vui lòng chọn nhận gà sống hoặc làm thịt hộ miễn phí.
            </p>
          )}
          <div
            role="radiogroup"
            aria-labelledby={id("service-legend")}
            aria-invalid={!!err.service}
            className="grid gap-3 sm:grid-cols-2"
          >
            {SERVICE_TYPES.map((s) => {
              const opt = SERVICE_TYPE_OPTIONS[s];
              const Icon = s === "LIVE" ? Leaf : PackageCheck;
              return (
                <label
                  key={s}
                  className={cn(
                    radioCardCls,
                    "group grid-cols-[44px_1fr_22px] p-4",
                    err.service && "border-error-700",
                  )}
                >
                  <input
                    type="radio"
                    value={s}
                    className="absolute opacity-0"
                    {...register("items.0.serviceType")}
                  />
                  <span className="grid size-11 place-items-center rounded-full bg-cream-100 text-bordeaux-700">
                    <Icon className="size-5" strokeWidth={1.6} aria-hidden />
                  </span>
                  <span>
                    <span className="block text-[0.97rem] leading-[1.3] font-semibold">
                      {opt.label}
                      {opt.free && (
                        <span className="ml-1.5 inline-block rounded-full bg-bordeaux-700 px-2 py-px align-[2px] text-[11px] font-bold tracking-[0.04em] text-white">
                          MIỄN PHÍ
                        </span>
                      )}
                    </span>
                    <span className="text-sm text-brown-600">{opt.hint}</span>
                  </span>
                  <RadioDot />
                </label>
              );
            })}
          </div>
          {serviceType === "BUTCHER" && (
            <div
              className="mt-3 rounded-md border border-bordeaux-100 bg-bordeaux-50 px-5 py-4"
              aria-live="polite"
            >
              <p className="font-semibold text-bordeaux-800">{BUTCHER_SERVICE_DESCRIPTION}</p>
              <p className="mt-3 flex justify-between border-t border-dashed border-bordeaux-100 pt-3 text-sm">
                <span>Phí dịch vụ làm thịt hộ</span>
                <b className="text-success-700">0đ</b>
              </p>
            </div>
          )}
          <FieldError id={id("service-err")} message={err.service} />
        </fieldset>
      )}

      {/* ---------------- Số lượng */}
      <div className="mb-5">
        <Label htmlFor={id("qty")} required>
          Số lượng
        </Label>
        <div className="flex items-center gap-3">
          <div className="inline-flex h-[50px] items-center rounded-sm border border-gray-300 bg-white">
            <button
              type="button"
              onClick={() => stepQuantity(-1)}
              aria-label="Giảm số lượng"
              disabled={quantity <= (product?.minQuantity ?? 1)}
              className="h-full w-12 cursor-pointer text-xl text-bordeaux-700 hover:bg-cream-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              −
            </button>
            <input
              id={id("qty")}
              type="number"
              inputMode="numeric"
              min={product?.minQuantity ?? 1}
              max={product?.maxQuantity}
              aria-invalid={!!err.quantity}
              aria-describedby={err.quantity ? id("qty-err") : undefined}
              className="h-full w-14 border-x border-gray-200 bg-transparent text-center text-[1.05rem] font-semibold [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
              {...register("items.0.quantity")}
            />
            <button
              type="button"
              onClick={() => stepQuantity(1)}
              aria-label="Tăng số lượng"
              disabled={!!product && quantity >= product.maxQuantity}
              className="h-full w-12 cursor-pointer text-xl text-bordeaux-700 hover:bg-cream-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              +
            </button>
          </div>
          {product?.priceUnit && <span className="text-brown-600">{product.priceUnit}</span>}
        </div>
        <FieldError id={id("qty-err")} message={err.quantity} />
      </div>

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
        className="mt-6 mb-5 grid gap-2 rounded-md border border-gold-200 bg-cream-50 p-5 text-[0.95rem]"
        aria-live="polite"
      >
        <SummaryRow label="Sản phẩm" value={product?.name ?? "Chưa chọn"} />
        <SummaryRow
          label="Số lượng"
          value={`${quantity}${product?.priceUnit ? ` ${product.priceUnit}` : ""}`}
        />
        {showService && (
          <SummaryRow
            label="Hình thức nhận"
            value={serviceType ? SERVICE_TYPE_SHORT_LABELS[serviceType] : "Chưa chọn"}
          />
        )}
        <SummaryRow label="Đơn giá tham khảo" value={unitPrice !== null ? formatVnd(unitPrice) : "—"} />
        {showService && serviceType === "BUTCHER" && (
          <SummaryRow label="Phí làm thịt hộ" value={<span className="text-success-700">0đ</span>} />
        )}
        <div className="mt-1 flex justify-between gap-4 border-t border-gold-200 pt-3">
          <span className="text-brown-600">Tạm tính</span>
          <span className="text-right font-serif text-xl font-semibold text-bordeaux-700">
            {unitPrice !== null ? formatVnd(unitPrice * quantity) : "—"}
          </span>
        </div>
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

function SummaryRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-brown-600">{label}</span>
      <span className="text-right font-semibold">{value}</span>
    </div>
  );
}
