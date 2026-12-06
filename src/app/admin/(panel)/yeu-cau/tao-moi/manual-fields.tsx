"use client";

import { useState } from "react";
import { districtsUrl, useLocationList, wardsUrl } from "@/components/inquiry/use-location-list";
import { FieldError } from "@/components/admin/action-form";
import { cn } from "@/lib/cn";
import { Hint, inputCls, Label } from "@/components/admin/ui";

interface Option {
  code: string;
  name: string;
}

/**
 * Nhiều sản phẩm/loại một lần (D-047): mỗi loại một ô số lượng (để trống/0 = không lấy).
 * Gà biếu: mỗi loại 2 ô "Nhận sống" / "Làm thịt hộ" – ghi đúng số khách nói, không chọn thay khách.
 * Tên ô: qty.<MÃ>.<id loại | ->.<LIVE | BUTCHER | -> – actions.ts đọc lại theo đúng mẫu này.
 */
export function ManualInquiryFields({
  products,
  provinces,
}: {
  products: {
    code: string;
    name: string;
    supportsButcher: boolean;
    choices: { variantId: string | null; label: string | null; priceLabel: string }[];
  }[];
  provinces: Option[];
}) {
  const [province, setProvince] = useState("");
  const [district, setDistrict] = useState("");
  // Quận/huyện theo tỉnh, phường/xã theo quận/huyện (D-050).
  const districts = useLocationList(districtsUrl(province));
  const wards = useLocationList(wardsUrl(district));
  const wardList = wards.list;

  return (
    <>
      <fieldset className="min-w-0">
        <legend className="mb-1.5 text-sm font-semibold text-brown-900">
          Sản phẩm & số lượng <span className="text-error-700">*</span>
        </legend>
        <Hint>Để trống hoặc 0 với sản phẩm khách không lấy. Ghi đúng hình thức nhận khách nói.</Hint>
        <div className="mt-2 grid divide-y divide-gray-200 rounded-md border border-gray-200">
          {products.map((p) => (
            <div key={p.code} className="grid gap-2 p-3">
              <div className="text-sm font-semibold text-brown-900">{p.name}</div>
              {p.choices.map((c) => (
                <div
                  key={c.variantId ?? "-"}
                  className="grid gap-2 rounded-sm bg-cream-50 p-2.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                >
                  <div className="min-w-0 text-sm">
                    {c.label && <span className="font-semibold text-brown-900">{c.label} · </span>}
                    <span className="text-brown-600">{c.priceLabel}</span>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {(p.supportsButcher
                      ? ([
                          ["LIVE", "Nhận sống"],
                          ["BUTCHER", "Làm thịt hộ"],
                        ] as const)
                      : ([[null, "Số lượng"]] as const)
                    ).map(([st, label]) => {
                      const name = `qty.${p.code}.${c.variantId ?? "-"}.${st ?? "-"}`;
                      return (
                        <div key={name} className="grid gap-1">
                          <label htmlFor={name} className="text-[0.82rem] text-brown-700">
                            {label}
                          </label>
                          <input
                            id={name}
                            name={name}
                            type="number"
                            inputMode="numeric"
                            min={0}
                            placeholder="0"
                            className={cn(inputCls, "w-24")}
                          />
                          <FieldError name={name} />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
        <FieldError name="items" />
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="provinceCode" required>
            Tỉnh/Thành phố
          </Label>
          <select
            id="provinceCode"
            name="provinceCode"
            value={province}
            onChange={(e) => {
              setProvince(e.target.value);
              setDistrict("");
            }}
            className={inputCls}
          >
            <option value="">Chọn tỉnh/thành phố</option>
            {provinces.map((p) => (
              <option key={p.code} value={p.code}>
                {p.name}
              </option>
            ))}
          </select>
          <FieldError name="provinceCode" />
        </div>
        <div>
          <Label htmlFor="districtCode" required>
            Quận/Huyện
          </Label>
          <select
            key={province}
            id="districtCode"
            name="districtCode"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            disabled={districts.list.length === 0}
            className={inputCls}
          >
            <option value="">
              {!province
                ? "Chọn tỉnh/thành trước"
                : districts.state === "loading"
                  ? "Đang tải…"
                  : "Chọn quận/huyện"}
            </option>
            {districts.list.map((d) => (
              <option key={d.code} value={d.code}>
                {d.name}
              </option>
            ))}
          </select>
          <FieldError name="districtCode" />
        </div>
        <div>
          <Label htmlFor="wardCode">Phường/Xã/Thị trấn</Label>
          <select
            key={district}
            id="wardCode"
            name="wardCode"
            disabled={wardList.length === 0}
            className={inputCls}
          >
            <option value="">
              {!district
                ? "Chọn quận/huyện trước"
                : wards.state === "loading"
                  ? "Đang tải…"
                  : wardList.length === 0
                    ? "Không có phường/xã"
                    : "Chọn phường/xã"}
            </option>
            {wardList.map((w) => (
              <option key={w.code} value={w.code}>
                {w.name}
              </option>
            ))}
          </select>
          <FieldError name="wardCode" />
        </div>
      </div>
    </>
  );
}
