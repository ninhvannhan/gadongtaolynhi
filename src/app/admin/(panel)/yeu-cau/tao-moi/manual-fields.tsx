"use client";

import { useEffect, useState } from "react";
import { FieldError } from "@/components/admin/action-form";
import { Hint, inputCls, Label } from "@/components/admin/ui";

interface Option {
  code: string;
  name: string;
}

/** Chọn sản phẩm (hình thức nhận chỉ hiện cho Gà biếu sống – không chọn sẵn) và tỉnh → phường/xã. */
export function ManualInquiryFields({
  products,
  provinces,
}: {
  products: { code: string; name: string; supportsButcher: boolean; priceLabel: string }[];
  provinces: Option[];
}) {
  const [productCode, setProductCode] = useState("");
  const [province, setProvince] = useState("");
  const [wards, setWards] = useState<{ province: string; list: Option[] } | null>(null);
  const product = products.find((p) => p.code === productCode);

  useEffect(() => {
    if (!province) return;
    const ctrl = new AbortController();
    fetch(`/api/locations/provinces/${encodeURIComponent(province)}/wards`, { signal: ctrl.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Option[]>) : []))
      .then((list) => setWards({ province, list }))
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [province]);
  const wardList = wards?.province === province ? wards.list : [];

  return (
    <>
      <div>
        <Label htmlFor="productCode" required>
          Sản phẩm
        </Label>
        <select
          id="productCode"
          name="productCode"
          value={productCode}
          onChange={(e) => setProductCode(e.target.value)}
          className={inputCls}
        >
          <option value="">Chọn sản phẩm</option>
          {products.map((p) => (
            <option key={p.code} value={p.code}>
              {p.name} – {p.priceLabel}
            </option>
          ))}
        </select>
        <FieldError name="items.0.productCode" />
      </div>
      {product?.supportsButcher && (
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold text-brown-900">
            Hình thức nhận <span className="text-error-700">*</span>
          </legend>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="radio" name="serviceType" value="LIVE" /> Nhận gà sống
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="serviceType" value="BUTCHER" /> Làm thịt hộ miễn phí (hút chân không
              nguyên con)
            </label>
          </div>
          <Hint>Ghi đúng lựa chọn khách nói – không chọn thay khách.</Hint>
          <FieldError name="items.0.serviceType" />
        </fieldset>
      )}
      <div>
        <Label htmlFor="quantity" required>
          Số lượng
        </Label>
        <input id="quantity" name="quantity" type="number" min={1} defaultValue={1} className={inputCls} />
        <FieldError name="items.0.quantity" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="provinceCode" required>
            Tỉnh/Thành phố
          </Label>
          <select
            id="provinceCode"
            name="provinceCode"
            value={province}
            onChange={(e) => setProvince(e.target.value)}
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
          <Label htmlFor="wardCode">Phường/Xã</Label>
          <select
            key={province}
            id="wardCode"
            name="wardCode"
            disabled={wardList.length === 0}
            className={inputCls}
          >
            <option value="">
              {province && wardList.length === 0 ? "Chưa có danh sách" : "Chọn phường/xã"}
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
