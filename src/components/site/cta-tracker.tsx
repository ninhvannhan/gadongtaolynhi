"use client";

import { useEffect } from "react";
import { dispatchOrderIntent, parseOrderIntent } from "@/components/inquiry/order-intent";
import { captureAttribution } from "@/lib/attribution";
import { track, type TrackEvent } from "@/lib/tracking";

const CTA_EVENTS = new Set<TrackEvent>(["click_phone", "click_zalo", "click_order"]);

/**
 * Một listener duy nhất cho mọi CTA có data-track / data-order (giữ các component còn lại là
 * Server Component). data-track: tên event · data-loc: vị trí · data-order: mã sản phẩm chọn sẵn.
 */
export function CtaTracker() {
  useEffect(() => {
    captureAttribution();
    function onClick(e: MouseEvent) {
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-track],[data-order]");
      if (!el) return;
      const ev = el.dataset.track as TrackEvent | undefined;
      if (ev && CTA_EVENTS.has(ev)) {
        track(ev, { cta_location: el.dataset.loc, item_id: el.dataset.order });
      }
      const intent = parseOrderIntent(el);
      if (intent) dispatchOrderIntent(intent);
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
