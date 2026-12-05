import { ArrowRight, CircleCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Eyebrow } from "@/components/site/section-heading";
import { ImagePlaceholder } from "@/components/site/image-placeholder";
import { cn } from "@/lib/cn";
import type { LandingContent } from "@/modules/content/landing-content";

function Title({ title, emphasis }: { title: string; emphasis?: string }) {
  const i = emphasis ? title.indexOf(emphasis) : -1;
  if (!emphasis || i < 0) return <>{title}</>;
  return (
    <>
      {title.slice(0, i)}
      <em className="text-bordeaux-700 italic">{emphasis}</em>
      {title.slice(i + emphasis.length)}
    </>
  );
}

export function HeroSection({ content }: { content: LandingContent<"hero"> }) {
  return (
    <section id="top" className="relative pt-[clamp(24px,4vw,64px)] pb-(--section-y)">
      <div className="container-page grid items-center gap-8 lg:grid-cols-[1.05fr_.95fr] lg:gap-16">
        <div>
          {content.eyebrow && <Eyebrow>{content.eyebrow}</Eyebrow>}
          {content.title && (
            <h1 className="mb-5">
              <Title title={content.title} emphasis={content.titleEmphasis} />
            </h1>
          )}
          {content.description && <p className="text-lead text-brown-600">{content.description}</p>}
          <div className="mt-8 grid gap-3 sm:flex">
            <a
              href="#dat-hang"
              data-track="click_order"
              data-loc="hero"
              className={buttonVariants({ size: "lg" })}
            >
              {content.primaryCtaLabel ?? "Tư vấn & đặt hàng"} <ArrowRight aria-hidden />
            </a>
            <a href="#san-pham" className={buttonVariants({ variant: "outline", size: "lg" })}>
              {content.secondaryCtaLabel ?? "Xem sản phẩm"}
            </a>
          </div>
          {content.highlights.length > 0 && (
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-gray-200 pt-6">
              {content.highlights.map((h) => (
                <li key={h} className="flex items-center gap-2 text-sm font-medium text-brown-700">
                  <CircleCheck className="size-[18px] text-gold-700" aria-hidden />
                  {h}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="relative -order-1 lg:order-none">
          <ImagePlaceholder
            ratio="3 / 2"
            className={cn("shadow-lg lg:aspect-[4/4.6]!")}
            label="Ảnh Gà Đông Tảo – sẽ cập nhật ảnh thật"
          />
          <div className="absolute bottom-10 -left-10 hidden max-w-[230px] rounded-md border border-gold-300/35 bg-bordeaux-800 px-[18px] py-3.5 text-cream-50 shadow-lg lg:block">
            <strong className="block font-serif text-[1.05rem] leading-[1.25] font-semibold text-gold-300">
              Làm thịt hộ miễn phí
            </strong>
            <span className="text-sm opacity-90">Làm sạch · không chế biến · hút chân không nguyên con</span>
          </div>
        </div>
      </div>
    </section>
  );
}
