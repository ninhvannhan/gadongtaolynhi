import { ArrowRight, Check, X } from "lucide-react";
import { pickerAnchor } from "@/components/inquiry/order-model";
import { buttonVariants } from "@/components/ui/button";
import { Eyebrow } from "@/components/site/section-heading";
import { ImagePlaceholder } from "@/components/site/image-placeholder";
import type { LandingContent } from "@/modules/content/landing-content";
import {
  BUTCHER_EXCLUDES,
  BUTCHER_INCLUDES,
  BUTCHER_MESSAGE,
  BUTCHER_STEPS,
} from "@/modules/inquiry/domain/butcher-service";
import type { ProductView } from "@/modules/product/server/queries";

/** Section nhấn "Làm thịt hộ miễn phí" (FR-L06). Phạm vi dịch vụ lấy từ nghiệp vụ đã chốt, không sửa trong Admin. */
export function ButcherSection({
  content,
  product,
}: {
  content: LandingContent<"butcher_service">;
  /** Gà Đông Tảo biếu (sống) – nếu chưa hiển thị công khai thì ẩn nút đặt hàng. */
  product: ProductView | undefined;
}) {
  return (
    <section
      id="lam-thit-ho"
      className="section-y relative overflow-hidden bg-[radial-gradient(1200px_500px_at_85%_-10%,rgba(184,151,90,.18),transparent_60%),linear-gradient(180deg,var(--color-bordeaux-900),var(--color-bordeaux-950))] text-cream-50 [&_h2]:text-cream-50 [&_h3]:text-cream-50"
    >
      <div className="container-page">
        <div className="mx-auto mb-12 max-w-[860px] text-center">
          {content.eyebrow && (
            <Eyebrow center dark>
              {content.eyebrow}
            </Eyebrow>
          )}
          <h2>{content.title ?? "Làm thịt hộ miễn phí"}</h2>
          <p className="mt-5 font-serif text-lead font-medium text-gold-300 italic">“{BUTCHER_MESSAGE}”</p>
          <p className="mt-6 inline-flex items-center gap-3 rounded-full border border-gold-300/50 px-[18px] py-2.5 font-semibold">
            Phí dịch vụ <b className="font-serif text-xl leading-none text-gold-300">0đ</b>
          </p>
        </div>

        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {BUTCHER_STEPS.map((s, i) => (
            <li
              key={s.title}
              className="grid grid-cols-[96px_1fr] items-center gap-4 rounded-md border border-gold-300/18 bg-cream-50/4 p-3 lg:grid-cols-1 lg:items-start lg:p-4"
            >
              <ImagePlaceholder dark compact ratio="1 / 1" className="lg:aspect-[4/3]!" label={s.title} />
              <div>
                <span className="text-[0.8rem] leading-none font-semibold tracking-[0.14em] text-gold-300 uppercase">
                  Bước {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-1.5 mb-1 text-[1.1rem]">{s.title}</h3>
                <p className="text-sm text-cream-50/78">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-10 grid gap-6 rounded-lg border border-gold-300/25 bg-cream-50/6 p-6 lg:grid-cols-2">
          <div>
            <h3 className="text-[1.15rem]">Bao gồm</h3>
            <ul className="mt-4 flex flex-wrap gap-2">
              {BUTCHER_INCLUDES.map((t) => (
                <li
                  key={t}
                  className="inline-flex items-center gap-1.5 rounded-full border border-gold-300/35 bg-gold-300/14 px-3.5 py-2 text-sm font-medium text-gold-300"
                >
                  <Check className="size-4" aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-[1.15rem]">Không bao gồm</h3>
            <ul className="mt-4 flex flex-wrap gap-2">
              {BUTCHER_EXCLUDES.map((t) => (
                <li
                  key={t}
                  className="inline-flex items-center gap-1.5 rounded-full border border-cream-50/20 bg-cream-50/8 px-3.5 py-2 text-sm font-medium"
                >
                  <X className="size-4 text-[#F0A89F]" aria-hidden />
                  <span>
                    <span className="sr-only">Không </span>
                    {t}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {product && (
          <div className="mt-10 grid justify-center gap-3 text-center sm:flex">
            <a
              href={`#${pickerAnchor(product.code)}`}
              data-order={product.code}
              data-highlight-service="true"
              data-track="click_order"
              data-loc="butcher_section"
              className={buttonVariants({ variant: "onDark", size: "lg" })}
            >
              Đặt Gà Đông Tảo biếu <ArrowRight aria-hidden />
            </a>
            <a
              href={`/san-pham/${product.slug}`}
              className={buttonVariants({ variant: "outlineLight", size: "lg" })}
            >
              Xem chi tiết sản phẩm
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
