/**
 * Dữ liệu seed – CHỈ thông tin đã chốt trong nghiệp vụ. Không có giá, hotline, địa chỉ,
 * nguồn gốc, chứng nhận… (chủ kinh doanh nhập trong Admin). Sản phẩm mặc định chưa xuất bản.
 */
import { PRODUCT_CATALOG } from "../../src/modules/product/domain/catalog";
import { BUTCHER_SERVICE_DESCRIPTION } from "../../src/modules/inquiry/domain/service-rules";

export const ROLE_SEED = [
  { code: "OWNER", name: "Chủ kinh doanh", description: "Toàn quyền, xác nhận thông tin pháp lý/nguồn gốc" },
  { code: "ADMIN", name: "Quản trị", description: "Quản lý yêu cầu, sản phẩm, nội dung, người dùng" },
  { code: "STAFF", name: "Nhân viên", description: "Xử lý yêu cầu đặt hàng" },
  { code: "EDITOR", name: "Biên tập", description: "Sửa nội dung, ảnh, FAQ, SEO" },
] as const;

export const PRODUCT_SEED = PRODUCT_CATALOG.map((p) => ({
  code: p.code,
  slug: p.slug,
  name: p.defaultName,
  kind: p.kind,
  shippingCategory: p.shippingCategory,
  supportsButcherService: p.supportsButcherService,
  sortOrder: p.sortOrder,
  specification: p.supportsButcherService ? `Làm thịt hộ miễn phí: ${BUTCHER_SERVICE_DESCRIPTION}` : null,
  price: null,
  isPublished: false,
}));

export const LANDING_SECTION_SEED = [
  { key: "hero", sortOrder: 1, isVisible: true },
  { key: "about", sortOrder: 2, isVisible: true },
  { key: "products", sortOrder: 3, isVisible: true },
  { key: "butcher_service", sortOrder: 4, isVisible: true },
  { key: "origin_process", sortOrder: 5, isVisible: false },
  { key: "packaging", sortOrder: 6, isVisible: true },
  { key: "reasons", sortOrder: 7, isVisible: true },
  { key: "gallery", sortOrder: 8, isVisible: false },
  { key: "faq", sortOrder: 9, isVisible: true },
  { key: "order_form", sortOrder: 10, isVisible: true },
] as const;

/** FAQ trả lời trực tiếp từ nghiệp vụ đã chốt – trạng thái DRAFT chờ chủ duyệt. */
export const FAQ_SEED = [
  {
    question: "Gà Đông Tảo có những loại nào?",
    answer:
      "Chúng tôi có 4 sản phẩm: Gà Đông Tảo ủ muối, Gà Đông Tảo biếu (sống), Chân gà Đông Tảo ủ muối và Chân gà Đông Tảo tươi.",
  },
  {
    question: "Giá bán như thế nào?",
    answer:
      "Giá từng sản phẩm được niêm yết tại mục Sản phẩm. Khi nhận yêu cầu, nhân viên sẽ gọi xác nhận lại giá và phí vận chuyển trước khi chuẩn bị hàng.",
  },
  { question: "Có bán gà sống không?", answer: "Có. Với Gà Đông Tảo biếu, bạn có thể chọn nhận gà sống." },
  {
    question: "Có làm thịt hộ không?",
    answer:
      "Có. Khi đặt Gà Đông Tảo biếu, bạn chọn “Làm thịt hộ miễn phí”. Gà được làm thịt, làm sạch, hút chân không nguyên con.",
  },
  {
    question: "Làm thịt hộ có mất phí không?",
    answer: "Không. Dịch vụ làm thịt hộ miễn phí, phí dịch vụ 0đ.",
  },
  {
    question: "Gà làm thịt được đóng gói thế nào?",
    answer:
      "Gà được làm sạch, hút chân không và đóng gói nguyên con, không chặt nhỏ, bảo quản lạnh phù hợp trước khi giao.",
  },
  {
    question: "Gà có được chế biến không?",
    answer:
      "Với dịch vụ làm thịt hộ: không. Gà chỉ được làm sạch – không tẩm ướp, không nấu chín, không chế biến. Nếu bạn muốn sản phẩm đã chế biến, hãy chọn Gà Đông Tảo ủ muối hoặc Chân gà Đông Tảo ủ muối.",
  },
  {
    question: "Có giao hàng toàn quốc không?",
    answer:
      "Khả năng giao phụ thuộc vào từng sản phẩm và khu vực. Nhân viên sẽ xác nhận với bạn trước khi xác nhận đơn.",
  },
  {
    question: "Đặt hàng bằng cách nào?",
    answer:
      "Bạn có thể gọi hotline, nhắn Zalo hoặc gửi form đặt hàng trên trang. Không cần tạo tài khoản. Nhân viên sẽ liên hệ xác nhận thông tin.",
  },
  // "Bảo quản như thế nào?" – chờ chủ kinh doanh xác nhận, không seed câu trả lời.
].map((f, i) => ({ ...f, sortOrder: i + 1 }));

/** Khóa cài đặt – giá trị rỗng, chủ kinh doanh nhập trong Admin. */
export const SITE_SETTING_KEYS = [
  "brand_name",
  "logo_media_id",
  "hotline",
  "zalo_url",
  "email",
  "address",
  "working_hours",
  "service_area",
  "social_links",
  "legal_info",
  "google_business_profile_url",
  "ga4_id",
  "gtm_id",
  "meta_pixel_id",
  "gsc_verification",
  "notification_channels",
  "turnstile_enabled",
] as const;

export const PAGE_SEED = [
  { slug: "gioi-thieu", title: "Giới thiệu", requiresOwnerConfirmation: false },
  { slug: "nguon-goc-ga-dong-tao", title: "Nguồn gốc Gà Đông Tảo", requiresOwnerConfirmation: true },
  { slug: "quy-trinh-so-che", title: "Quy trình sơ chế", requiresOwnerConfirmation: false },
  { slug: "bao-quan-ga-dong-tao", title: "Bảo quản Gà Đông Tảo", requiresOwnerConfirmation: true },
  { slug: "lien-he", title: "Liên hệ", requiresOwnerConfirmation: false },
  { slug: "chinh-sach-bao-mat", title: "Chính sách bảo mật", requiresOwnerConfirmation: true },
  { slug: "chinh-sach-van-chuyen", title: "Chính sách vận chuyển", requiresOwnerConfirmation: true },
  { slug: "chinh-sach-doi-tra", title: "Chính sách đổi trả", requiresOwnerConfirmation: true },
] as const;

export const REDIRECT_SEED = [{ fromPath: "/san-pham", toPath: "/#san-pham", statusCode: 301 }] as const;
