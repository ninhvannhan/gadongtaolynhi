/**
 * Ô nhập dùng trong ActionForm: nhãn + gợi ý + lỗi theo trường. Khi `locked` (không đủ quyền), ô chỉ
 * đọc nhưng vẫn gửi giá trị hiện tại để service so sánh – service mới là nơi kiểm quyền thật.
 */
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { FieldError } from "./action-form";
import { Hint, inputCls, Label } from "./ui";

interface Base {
  name: string;
  label: ReactNode;
  hint?: ReactNode;
  required?: boolean;
  locked?: boolean;
  className?: string;
}

export function TextField({
  name,
  label,
  hint,
  required,
  locked,
  className,
  defaultValue,
  maxLength,
  type = "text",
  inputMode,
  placeholder,
}: Base & {
  defaultValue?: string | number | null;
  maxLength?: number;
  type?: "text" | "number" | "url" | "email" | "tel";
  inputMode?: "numeric" | "tel" | "url" | "email" | "text";
  placeholder?: string;
}) {
  return (
    <div className={className}>
      <Label htmlFor={`f-${name}`} required={required}>
        {label}
      </Label>
      <input
        id={`f-${name}`}
        name={name}
        type={type}
        inputMode={inputMode}
        defaultValue={defaultValue ?? ""}
        maxLength={maxLength}
        placeholder={placeholder}
        readOnly={locked}
        className={cn(inputCls, locked && "bg-cream-50 text-gray-500")}
      />
      {hint && <Hint>{hint}</Hint>}
      <FieldError name={name} />
    </div>
  );
}

export function TextArea({
  name,
  label,
  hint,
  required,
  locked,
  className,
  defaultValue,
  maxLength,
  rows = 4,
}: Base & { defaultValue?: string | null; maxLength?: number; rows?: number }) {
  return (
    <div className={className}>
      <Label htmlFor={`f-${name}`} required={required}>
        {label}
      </Label>
      <textarea
        id={`f-${name}`}
        name={name}
        rows={rows}
        defaultValue={defaultValue ?? ""}
        maxLength={maxLength}
        readOnly={locked}
        className={cn(inputCls, locked && "bg-cream-50 text-gray-500")}
      />
      {hint && <Hint>{hint}</Hint>}
      <FieldError name={name} />
    </div>
  );
}

export function CheckboxField({
  name,
  label,
  hint,
  locked,
  className,
  defaultChecked,
}: Omit<Base, "required"> & { defaultChecked?: boolean }) {
  return (
    <div className={className}>
      <label className="flex items-start gap-2.5 text-sm font-semibold text-brown-900">
        <input
          type="checkbox"
          name={locked ? undefined : name}
          defaultChecked={defaultChecked}
          disabled={locked}
          className="mt-0.5 size-4 accent-bordeaux-700"
        />
        <span>{label}</span>
      </label>
      {/* Ô bị khóa: gửi lại giá trị hiện tại */}
      {locked && defaultChecked && <input type="hidden" name={name} value="on" />}
      {hint && <Hint>{hint}</Hint>}
      <FieldError name={name} />
    </div>
  );
}
