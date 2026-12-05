"use client";

import { useEffect } from "react";
import { track } from "@/lib/tracking";

/** view_item khi mở trang sản phẩm (conversion-tracking.md §2). */
export function ViewItemTracker({ code, name, price }: { code: string; name: string; price: number | null }) {
  useEffect(() => {
    track("view_item", { item_id: code, item_name: name, price: price ?? undefined, currency: "VND" });
  }, [code, name, price]);
  return null;
}
