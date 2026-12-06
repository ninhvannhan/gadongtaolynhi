"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, LoaderCircle, Phone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { useForm, useWatch, type FieldErrors, type FieldPath } from "react-hook-form";
import { buttonVariants } from "@/components/ui/button";
import { getAttribution } from "@/lib/attribution";
import { cn } from "@/lib/cn";
import { track } from "@/lib/tracking";
import { rememberLead, submitInquiry } from "@/modules/inquiry/client/submit-inquiry";
import {
  type CreateInquiryData,
  type CreateInquiryInput,
  createInquiryInputSchema,
} from "@/modules/inquiry/schemas";
import type { ContactInfo } from "@/components/site/contact";
import { buildLines, type FormProduct } from "./order-model";
import { districtsUrl, useLocationList, wardsUrl } from "./use-location-list";
import { orderStore, useOrderState } from "./order-store";
import { OrderSummaryCard, ProductPicker, useOrderSync } from "./product-picker";

export type { FormProduct } from "./order-model";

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
  /** Khối Sản phẩm (bảng giá kiêm bảng chọn) không hiển thị trên trang → hiện bảng chọn ngay trong form. */
  pickerInForm?: boolean;
}

type Banner = "validation" | "server_error" | "rate_limited" | null;

// ---------------------------------------------------------------- helpers UI
const inputCls =
  "min-h-[50px] w-full rounded-sm border border-gray-300 bg-white px-3.5 py-3 text-base leading-[1.4] text-brown-900 transition-[border-color,box-shadow] placeholder:text-[#A39B92] hover:border-gray-500 focus:border-bordeaux-700 focus:shadow-[0_0_0_3px_var(--color-bordeaux-100)] focus:outline-none aria-invalid:border-error-700 aria-invalid:bg-[#FFFBFA] disabled:cursor-not-allowed disabled:bg-cream-50 disabled:text-gray-500";

const selectCls = cn(
  inputCls,
  "appearance-none bg-[url(/icons/chevron-down.svg)] bg-[right_12px_center] bg-no-repeat pr-10",
);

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
/** Bảng chọn đặt trong form (khi trang không có khối Sản phẩm) – tự xử lý nút "Đặt hàng" nơi khác. */
function InlinePicker({ products }: { products: FormProduct[] }) {
  useOrderSync(products);
  return <ProductPicker products={products} detailLinks={false} />;
}

export function InquiryForm({
  products,
  provinces,
  contact,
  consentName,
  privacyHref,
  pickerInForm = false,
}: InquiryFormProps) {
  const router = useRouter();
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;
  const [banner, setBanner] = useState<Banner>(null);
  /** Số lượng chọn ở bảng giá (dùng chung, giữ khi chuyển trang). */
  const { qty } = useOrderState();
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
      districtCode: "",
      wardCode: null,
      address: "",
      note: "",
      tracking: {},
      antiSpam: { hp: "", startedAt: 0, turnstileToken: null },
      idempotencyKey: null,
    },
  });

  const provinceCode = useWatch({ control, name: "provinceCode" });
  const districtCode = useWatch({ control, name: "districtCode" });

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

  // Mốc thời gian chống spam + khóa chống gửi trùng (FR-F08, FR-F12).
  useEffect(() => {
    setValue("antiSpam.startedAt", Date.now());
    setValue("idempotencyKey", crypto.randomUUID());
  }, [setValue]);

  // Quận/huyện theo tỉnh, phường/xã theo quận/huyện (ô cấp dưới được xóa ở onChange của ô cấp trên).
  const districts = useLocationList(districtsUrl(provinceCode));
  const wards = useLocationList(wardsUrl(districtCode));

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
        orderStore.clear();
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
    district: errors.districtCode?.message,
    ward: errors.wardCode?.message,
    address: errors.address?.message,
    note: errors.note?.message,
    consent: errors.consent?.message,
  };
  const errorCount = countErrors(errors);
  // Báo lỗi theo dòng về bảng chọn (hiện cạnh ô số lượng) – so sánh nội dung nên không vẽ lại vô hạn.
  useEffect(() => {
    orderStore.setLineErrors(lineErrors);
  });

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

      {/* ---------------- Sản phẩm: bảng chọn (khi trang không có khối Sản phẩm) + tóm tắt (D-047) */}
      {pickerInForm && (
        <div className="mb-5">
          <InlinePicker products={products} />
        </div>
      )}
      <div className="mb-6">
        <OrderSummaryCard products={products} mode="form" editHref={pickerInForm ? null : "#san-pham"} />
        <FieldError id={id("product-err")} message={err.product} />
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

      {/* ---------------- Địa chỉ: Tỉnh → Quận/Huyện → Phường/Xã (danh mục 63 tỉnh – D-050) */}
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
            className={selectCls}
            {...register("provinceCode", {
              onChange: () => {
                setValue("districtCode", "");
                setValue("wardCode", null);
              },
            })}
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
          <Label htmlFor={id("district")} required>
            Quận/Huyện
          </Label>
          <select
            id={id("district")}
            autoComplete="address-level2"
            disabled={!provinceCode || districts.list.length === 0}
            aria-invalid={!!err.district}
            aria-describedby={err.district ? id("district-err") : id("district-hint")}
            className={selectCls}
            {...register("districtCode", { onChange: () => setValue("wardCode", null) })}
          >
            <option value="">
              {!provinceCode
                ? "Chọn tỉnh/thành trước"
                : districts.state === "loading"
                  ? "Đang tải…"
                  : "Chọn quận/huyện"}
            </option>
            {districts.list.map((d) => (
              <option key={d.code} value={d.code}>
                {d.name}
              </option>
            ))}
          </select>
          {districts.state === "error" && (
            <p id={id("district-hint")} className="mt-1.5 text-sm text-gray-500">
              Không tải được danh sách – vui lòng thử lại
              {hasDirectContact ? <>, hoặc {contactLinks}.</> : "."}
            </p>
          )}
          <FieldError id={id("district-err")} message={err.district} />
        </div>
        <div className="mb-5">
          <Label htmlFor={id("ward")}>Phường/Xã/Thị trấn</Label>
          <select
            id={id("ward")}
            autoComplete="address-level3"
            disabled={!districtCode || wards.list.length === 0}
            aria-invalid={!!err.ward}
            aria-describedby={id("ward-hint")}
            className={selectCls}
            {...register("wardCode", { setValueAs: (v: string) => v || null })}
          >
            <option value="">
              {!districtCode
                ? "Chọn quận/huyện trước"
                : wards.state === "loading"
                  ? "Đang tải…"
                  : wards.list.length === 0
                    ? "Không có phường/xã"
                    : "Chọn phường/xã"}
            </option>
            {wards.list.map((w) => (
              <option key={w.code} value={w.code}>
                {w.name}
              </option>
            ))}
          </select>
          <p id={id("ward-hint")} className="mt-1.5 text-sm text-gray-500">
            {wards.state === "error"
              ? "Không tải được danh sách – bạn có thể ghi phường/xã vào địa chỉ chi tiết."
              : districtCode && wards.state === "idle" && wards.list.length === 0
                ? "Vui lòng ghi rõ địa chỉ trong ô địa chỉ chi tiết."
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
