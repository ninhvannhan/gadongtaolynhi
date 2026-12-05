"use client";

import { Tabs } from "radix-ui";
import { ImagePlaceholder } from "@/components/site/image-placeholder";

export function ProcessTabs({ tabs }: { tabs: { label: string; title: string; body: string }[] }) {
  return (
    <Tabs.Root defaultValue="0">
      <Tabs.List
        aria-label="Quy trình"
        className="mb-8 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] md:justify-center"
      >
        {tabs.map((t, i) => (
          <Tabs.Trigger
            key={t.label}
            value={String(i)}
            className="flex-none cursor-pointer rounded-full border border-gray-300 bg-white px-[18px] py-2.5 text-[0.95rem] leading-none font-medium text-brown-700 data-[state=active]:border-bordeaux-700 data-[state=active]:bg-bordeaux-700 data-[state=active]:text-white"
          >
            {t.label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {tabs.map((t, i) => (
        <Tabs.Content
          key={t.label}
          value={String(i)}
          forceMount
          className="grid items-center gap-8 data-[state=inactive]:hidden lg:grid-cols-2 lg:gap-16"
        >
          <ImagePlaceholder />
          <div>
            <h3>{t.title}</h3>
            <p className="mt-4 whitespace-pre-line text-brown-600">{t.body}</p>
          </div>
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
