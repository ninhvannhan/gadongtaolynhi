"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { buttonVariants } from "@/components/ui/button";
import { track } from "@/lib/tracking";
import { takeUntrackedLead } from "@/modules/inquiry/client/submit-inquiry";

/** Nút sao chép mã yêu cầu. */
export function CopyCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          /* trình duyệt chặn clipboard – khách vẫn đọc được mã */
        }
      }}
    >
      {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
      <span aria-live="polite">{copied ? "Đã sao chép" : "Sao chép mã"}</span>
    </button>
  );
}

/**
 * Bắn lead_success đúng 1 lần cho yêu cầu vừa gửi thành công trong phiên này
 * (không bắn khi tải lại trang hoặc mở link /cam-on trực tiếp). Không gửi mã yêu cầu lên analytics.
 */
export function LeadSuccessTracker({ code }: { code: string }) {
  useEffect(() => {
    const lead = takeUntrackedLead(code);
    if (lead) {
      track("lead_success", {
        item_id: lead.itemId,
        service_type: lead.serviceType,
        quantity: lead.quantity,
        line_count: lead.lineCount ?? 1,
        currency: "VND",
      });
    }
  }, [code]);
  return null;
}
