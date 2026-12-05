"use client";

/**
 * Form gọi Server Action với useActionState. Gửi bằng onSubmit + startTransition (không dùng
 * <form action>) để React KHÔNG tự xóa dữ liệu đang nhập khi máy chủ báo lỗi.
 * Lỗi theo trường hiển thị qua <FieldError name="…" />.
 */
import {
  createContext,
  type ReactNode,
  startTransition,
  useActionState,
  useContext,
  useEffect,
  useRef,
} from "react";
import type { ActionResult } from "@/modules/admin/guard";
import { cn } from "@/lib/cn";
import { btnCls } from "./ui";

const Ctx = createContext<{ result: ActionResult<unknown> | null; pending: boolean }>({
  result: null,
  pending: false,
});

export function ActionForm<T>({
  action,
  children,
  className,
  confirm,
  resetOnSuccess,
  showSuccess = true,
}: {
  action: (prev: ActionResult<T> | null, form: FormData) => Promise<ActionResult<T>>;
  children: ReactNode;
  className?: string;
  /** Hỏi xác nhận trước khi gửi (thao tác khó hoàn tác). */
  confirm?: string;
  resetOnSuccess?: boolean;
  showSuccess?: boolean;
}) {
  const [result, run, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!result) return;
    if (result.ok && resetOnSuccess) ref.current?.reset();
    if (!result.ok) bannerRef.current?.focus();
  }, [result, resetOnSuccess]);

  return (
    <Ctx.Provider value={{ result: result as ActionResult<unknown> | null, pending }}>
      <form
        ref={ref}
        noValidate
        className={className}
        onSubmit={(e) => {
          e.preventDefault();
          if (confirm && !window.confirm(confirm)) return;
          const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
          startTransition(() => run(data));
        }}
      >
        {result && (!result.ok || (showSuccess && result.message)) && (
          <div
            ref={bannerRef}
            tabIndex={-1}
            role={result.ok ? "status" : "alert"}
            className={cn(
              "mb-4 rounded-sm px-4 py-3 text-sm outline-none",
              result.ok ? "bg-success-50 text-success-700" : "bg-error-50 text-error-700",
            )}
          >
            {result.message}
          </div>
        )}
        {children}
      </form>
    </Ctx.Provider>
  );
}

export function useFieldError(name: string): string | undefined {
  const { result } = useContext(Ctx);
  return result && !result.ok ? result.fields?.[name] : undefined;
}

export function FieldError({ name }: { name: string }) {
  const msg = useFieldError(name);
  return msg ? (
    <p className="mt-1 text-[0.82rem] font-medium text-error-700" role="alert">
      {msg}
    </p>
  ) : null;
}

export function SubmitButton({
  children,
  variant = "primary",
  name,
  value,
  className,
}: {
  children: ReactNode;
  variant?: "primary" | "outline" | "danger" | "ghost";
  name?: string;
  value?: string;
  className?: string;
}) {
  const { pending } = useContext(Ctx);
  return (
    <button type="submit" name={name} value={value} disabled={pending} className={btnCls(variant, className)}>
      {pending ? "Đang lưu…" : children}
    </button>
  );
}
