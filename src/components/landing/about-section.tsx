import { Gift, Leaf, MapPin, ShieldCheck } from "lucide-react";
import { Eyebrow } from "@/components/site/section-heading";
import { ImagePlaceholder } from "@/components/site/image-placeholder";
import type { LandingContent } from "@/modules/content/landing-content";

const POINT_ICONS = [Leaf, Gift, ShieldCheck];

export function AboutSection({ content }: { content: LandingContent<"about"> }) {
  const origin = content.origin.confirmed && content.origin.body ? content.origin : null;
  if (!content.title && !content.lead && content.points.length === 0 && !origin) return null;

  return (
    <section id="gioi-thieu" className="section-y bg-cream-100">
      <div className="container-page grid items-start gap-10 lg:grid-cols-[.9fr_1.1fr] lg:gap-16">
        <ImagePlaceholder ratio="4 / 5" />
        <div>
          {content.eyebrow && <Eyebrow>{content.eyebrow}</Eyebrow>}
          {content.title && <h2>{content.title}</h2>}
          {content.lead && <p className="mt-4 text-lead text-brown-600">{content.lead}</p>}
          {content.points.length > 0 && (
            <div className="mt-8 grid gap-6">
              {content.points.map((p, i) => {
                const Icon = POINT_ICONS[i % POINT_ICONS.length]!;
                return (
                  <div key={p.title} className="grid grid-cols-[44px_1fr] gap-4">
                    <span className="grid size-11 place-items-center rounded-full border border-gold-200 bg-white text-bordeaux-700">
                      <Icon className="size-5" strokeWidth={1.6} aria-hidden />
                    </span>
                    <div>
                      <h3 className="mb-1 text-[1.15rem]">{p.title}</h3>
                      <p className="text-brown-600">{p.body}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {origin && (
            <div className="mt-8 rounded-md border border-dashed border-gold-500 bg-white p-6">
              <h3 className="flex items-center gap-2 text-[1.1rem]">
                <MapPin className="size-5 text-gold-700" aria-hidden />
                {origin.title ?? "Nguồn gốc"}
              </h3>
              <p className="mt-4 whitespace-pre-line text-brown-600">{origin.body}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
