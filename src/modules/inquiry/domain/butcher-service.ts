/**
 * Phạm vi dịch vụ làm thịt hộ miễn phí, trình bày cho khách (BR-B01…B07, docs/microcopy.md §4).
 * Đây là NGHIỆP VỤ ĐÃ CHỐT, không phải nội dung marketing → giữ trong code, Admin không sửa được.
 */
import type { ServiceType } from "./service-rules";

export const BUTCHER_MESSAGE =
  "Làm thịt hộ miễn phí – Làm sạch – Không chế biến – Hút chân không nguyên con.";

export const BUTCHER_STEPS = [
  { title: "Khách chọn gà", body: "Chọn Gà Đông Tảo biếu và số lượng." },
  { title: "Yêu cầu làm thịt hộ", body: "Tích ô “Làm thịt hộ” cạnh số lượng khi chọn gà." },
  { title: "Làm sạch gà", body: "Làm thịt và làm sạch. Không tẩm ướp." },
  { title: "Hút chân không nguyên con", body: "Đóng gói nguyên con, không chặt nhỏ." },
  { title: "Bảo quản lạnh", body: "Bảo quản lạnh phù hợp trước khi giao." },
  { title: "Bàn giao vận chuyển", body: "Nhân viên xác nhận lịch giao với khách." },
] as const;

export const BUTCHER_INCLUDES = [
  "Làm thịt",
  "Làm sạch",
  "Hút chân không",
  "Nguyên con",
  "Bảo quản lạnh",
] as const;
export const BUTCHER_EXCLUDES = ["Tẩm ướp", "Nấu chín", "Chế biến", "Chặt nhỏ"] as const;

/** Nhãn hình thức nhận cho khách (form, trang sản phẩm, tóm tắt). */
export const SERVICE_TYPE_OPTIONS: Record<ServiceType, { label: string; hint: string; free: boolean }> = {
  LIVE: { label: "Nhận gà sống", hint: "Giao gà còn sống", free: false },
  BUTCHER: { label: "Làm thịt hộ", hint: "Hút chân không nguyên con", free: true },
};

export const SERVICE_TYPE_SHORT_LABELS: Record<ServiceType, string> = {
  LIVE: "Nhận sống",
  BUTCHER: "Làm thịt hộ",
};
