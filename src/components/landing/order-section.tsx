import { MessageCircle, Phone } from "lucide-react";
import { Eyebrow } from "@/components/site/section-heading";
import type { ContactInfo } from "@/components/site/contact";
import { type FormProduct, InquiryForm } from "@/components/inquiry/inquiry-form";
import type { LandingContent } from "@/modules/content/landing-content";

interface OrderSectionProps {
  content: LandingContent<"order_form">;
  products: FormProduct[];
  provinces: { code: string; name: string }[];
  contact: ContactInfo;
  workingHours?: string;
  consentName: string;
  privacyHref?: string;
  /** Trang không có khối Sản phẩm (bảng chọn) → hiện bảng chọn ngay trong form. */
  pickerInForm?: boolean;
}

export function OrderSection({
  content,
  products,
  provinces,
  contact,
  workingHours,
  consentName,
  privacyHref,
  pickerInForm,
}: OrderSectionProps) {
  return (
    <section id="dat-hang" className="section-y bg-cream-100">
      <div className="container-page grid gap-10 lg:grid-cols-[.8fr_1.2fr] lg:gap-16">
        <aside className="grid content-start gap-6 lg:sticky lg:top-[calc(var(--header-h)+24px)] lg:self-start">
          <div>
            {content.eyebrow && <Eyebrow>{content.eyebrow}</Eyebrow>}
            {content.title && <h2>{content.title}</h2>}
            {content.description && <p className="mt-4 text-lead text-brown-600">{content.description}</p>}
          </div>
          {content.steps.length > 0 && (
            <ol className="grid gap-4">
              {content.steps.map((s, i) => (
                <li key={s} className="grid grid-cols-[32px_1fr] gap-3 text-brown-700">
                  <span className="grid size-8 place-items-center rounded-full bg-gold-100 text-[0.9rem] font-bold text-gold-700">
                    {i + 1}
                  </span>
                  <span className="pt-1">{s}</span>
                </li>
              ))}
            </ol>
          )}
          {(contact.hotline || contact.zaloUrl) && (
            <div>
              <p className="mb-3 text-sm text-brown-600">Hoặc liên hệ trực tiếp:</p>
              <div className="grid gap-3">
                {contact.hotline && (
                  <a
                    href={`tel:${contact.hotline.tel}`}
                    data-track="click_phone"
                    data-loc="order_aside"
                    className="flex items-center gap-4 rounded-md border border-gray-200 bg-white px-5 py-4 no-underline hover:border-gold-500"
                  >
                    <span className="grid size-11 flex-none place-items-center rounded-full bg-bordeaux-700 text-white">
                      <Phone className="size-5" aria-hidden />
                    </span>
                    <span>
                      <strong className="block">Gọi {contact.hotline.display}</strong>
                      {workingHours && <span className="text-sm text-brown-600">{workingHours}</span>}
                    </span>
                  </a>
                )}
                {contact.zaloUrl && (
                  <a
                    href={contact.zaloUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-track="click_zalo"
                    data-loc="order_aside"
                    className="flex items-center gap-4 rounded-md border border-gray-200 bg-white px-5 py-4 no-underline hover:border-gold-500"
                  >
                    <span className="grid size-11 flex-none place-items-center rounded-full bg-zalo text-white">
                      <MessageCircle className="size-5" aria-hidden />
                    </span>
                    <span>
                      <strong className="block">Nhắn Zalo</strong>
                      <span className="text-sm text-brown-600">Tư vấn và gửi ảnh sản phẩm</span>
                    </span>
                  </a>
                )}
              </div>
            </div>
          )}
        </aside>

        <div className="rounded-lg border border-gray-200 bg-white p-[clamp(20px,3vw,40px)] shadow-md">
          <div className="mb-6">
            <h3 className="text-2xl">Thông tin đặt hàng</h3>
            <p className="mt-4 text-sm text-brown-600" id="required-note">
              Các trường có dấu <span className="text-error-700">*</span> là bắt buộc.
            </p>
          </div>
          {products.length > 0 ? (
            <InquiryForm
              products={products}
              provinces={provinces}
              contact={contact}
              consentName={consentName}
              privacyHref={privacyHref}
              pickerInForm={pickerInForm}
            />
          ) : (
            <p className="text-brown-600">
              Hiện chưa nhận đặt hàng qua form.{" "}
              {contact.hotline ? "Vui lòng gọi hotline để được tư vấn." : null}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
