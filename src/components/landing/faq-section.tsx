"use client";

import { Accordion } from "radix-ui";
import { Badge } from "@/components/ui/badge";
import { SectionHeading } from "@/components/site/section-heading";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  isPublished: boolean;
}

/**
 * FAQ dạng accordion (Radix). forceMount: câu trả lời luôn có trong HTML (SEO, tìm bằng Ctrl+F)
 * và chỉ ẩn bằng CSS khi đóng.
 */
export function FaqList({ items }: { items: FaqItem[] }) {
  return (
    <Accordion.Root
      type="single"
      collapsible
      defaultValue={items[0]?.id}
      className="mx-auto grid max-w-[860px] gap-3"
    >
      {items.map((f) => (
        <Accordion.Item
          key={f.id}
          value={f.id}
          className="rounded-md border border-gray-200 bg-white data-[state=open]:border-gold-500 data-[state=open]:shadow-sm"
        >
          <Accordion.Header asChild>
            <h3 className="font-sans text-base">
              <Accordion.Trigger className="group flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-5 text-left text-[1.02rem] font-semibold text-brown-900">
                <span>
                  {f.question}
                  {!f.isPublished && (
                    <Badge tone="warning" className="ml-2 align-middle">
                      Nháp
                    </Badge>
                  )}
                </span>
                <span
                  aria-hidden
                  className="grid size-7 flex-none place-items-center rounded-full border border-gold-500 text-xl leading-none font-normal text-gold-700"
                >
                  <span className="group-data-[state=open]:hidden">+</span>
                  <span className="hidden group-data-[state=open]:inline">–</span>
                </span>
              </Accordion.Trigger>
            </h3>
          </Accordion.Header>
          <Accordion.Content forceMount className="px-6 pb-5 text-brown-600 data-[state=closed]:hidden">
            {f.answer}
          </Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}

export function FaqSection({
  eyebrow,
  title,
  items,
}: {
  eyebrow?: string;
  title?: string;
  items: FaqItem[];
}) {
  if (items.length === 0) return null;
  return (
    <section id="hoi-dap" className="section-y">
      <div className="container-page">
        <SectionHeading eyebrow={eyebrow} title={title} />
        <FaqList items={items} />
      </div>
    </section>
  );
}
