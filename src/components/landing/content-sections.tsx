import { Badge } from "@/components/ui/badge";
import { SectionHeading } from "@/components/site/section-heading";
import { ImagePlaceholder } from "@/components/site/image-placeholder";
import type { LandingContent } from "@/modules/content/landing-content";
import { REASON_ICON_MAP } from "./icons";
import { ProcessTabs } from "./process-tabs";

export function OriginProcessSection({ content }: { content: LandingContent<"origin_process"> }) {
  if (content.tabs.length === 0) return null;
  return (
    <section id="quy-trinh" className="section-y">
      <div className="container-page">
        <SectionHeading eyebrow={content.eyebrow} title={content.title} description={content.description} />
        <ProcessTabs tabs={content.tabs} />
      </div>
    </section>
  );
}

const COLUMN_TONES = ["live", "fresh", "salted"] as const;

export function PackagingSection({ content }: { content: LandingContent<"packaging"> }) {
  if (content.columns.length === 0 && !content.policyBody) return null;
  return (
    <section id="dong-goi" className="section-y bg-cream-100">
      <div className="container-page">
        <SectionHeading eyebrow={content.eyebrow} title={content.title} description={content.description} />
        {content.columns.length > 0 && (
          <div className="grid gap-5 lg:grid-cols-3">
            {content.columns.map((c, i) => {
              const rows = [
                { label: "Áp dụng", value: c.appliesTo },
                { label: "Đóng gói", value: c.packaging },
                { label: "Bảo quản", value: c.storage },
              ].filter((r) => r.value);
              return (
                <div
                  key={c.title}
                  className="grid content-start gap-4 rounded-lg border border-gray-200 bg-white p-6"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-[1.2rem]">{c.title}</h3>
                    {c.badge && <Badge tone={COLUMN_TONES[i % 3]}>{c.badge}</Badge>}
                  </div>
                  <ImagePlaceholder />
                  {rows.length > 0 && (
                    <dl className="grid gap-3">
                      {rows.map((r) => (
                        <div key={r.label}>
                          <dt className="text-[0.78rem] font-semibold tracking-[0.12em] text-gold-700 uppercase">
                            {r.label}
                          </dt>
                          <dd className="mt-0.5 text-brown-700">{r.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              );
            })}
          </div>
        )}
        {content.policyBody && (
          <div className="mt-8 grid gap-2 rounded-md border-l-[3px] border-gold-500 bg-white px-6 py-5">
            {content.policyTitle && <strong>{content.policyTitle}</strong>}
            <p className="text-brown-600">{content.policyBody}</p>
          </div>
        )}
      </div>
    </section>
  );
}

export function ReasonsSection({ content }: { content: LandingContent<"reasons"> }) {
  if (content.items.length === 0) return null;
  return (
    <section id="ly-do" className="section-y">
      <div className="container-page">
        <SectionHeading eyebrow={content.eyebrow} title={content.title} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {content.items.map((r) => {
            const Icon = REASON_ICON_MAP[r.icon];
            return (
              <div
                key={r.title}
                className="grid content-start gap-3 rounded-lg border border-gray-200 bg-white p-6"
              >
                <span className="grid size-[52px] place-items-center rounded-full bg-bordeaux-50 text-bordeaux-700">
                  <Icon className="size-6" strokeWidth={1.6} aria-hidden />
                </span>
                <h3 className="text-[1.15rem]">{r.title}</h3>
                <p className="text-[0.95rem] text-brown-600">{r.body}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
