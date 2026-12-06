"use client";

import { useEffect, useState } from "react";

export interface LocationOption {
  code: string;
  name: string;
}

/**
 * Tải danh sách quận/huyện hoặc phường/xã theo cấp trên (D-050). `url` null = chưa chọn cấp trên.
 * Trạng thái suy ra từ kết quả gắn với url đã tải – không setState đồng bộ trong effect.
 */
export function useLocationList(url: string | null) {
  const [result, setResult] = useState<{ url: string; list: LocationOption[] | null } | null>(null);

  useEffect(() => {
    if (!url) return;
    const ctrl = new AbortController();
    fetch(url, { signal: ctrl.signal })
      .then((r) =>
        r.ok ? (r.json() as Promise<LocationOption[]>) : Promise.reject(new Error(String(r.status))),
      )
      .then((list) => setResult({ url, list }))
      .catch((e: unknown) => {
        if ((e as Error).name !== "AbortError") setResult({ url, list: null });
      });
    return () => ctrl.abort();
  }, [url]);

  const loaded = !!url && result?.url === url;
  const list = loaded ? (result.list ?? []) : [];
  const state: "idle" | "loading" | "error" = !url
    ? "idle"
    : !loaded
      ? "loading"
      : result.list
        ? "idle"
        : "error";
  return { list, state };
}

export const districtsUrl = (provinceCode: string | null | undefined) =>
  provinceCode ? `/api/locations/provinces/${encodeURIComponent(provinceCode)}/districts` : null;

export const wardsUrl = (districtCode: string | null | undefined) =>
  districtCode ? `/api/locations/districts/${encodeURIComponent(districtCode)}/wards` : null;
