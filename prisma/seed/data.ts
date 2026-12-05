/**
 * Dữ liệu seed – CHỈ thông tin đã chốt trong nghiệp vụ. Không có giá, hotline, địa chỉ,
 * nguồn gốc, chứng nhận… (chủ kinh doanh nhập trong Admin). Sản phẩm mặc định chưa xuất bản.
 */
import { PRODUCT_CATALOG } from "../../src/modules/product/domain/catalog";
import { BUTCHER_SERVICE_DESCRIPTION } from "../../src/modules/inquiry/domain/service-rules";
import type { LandingSectionKey, landingContentSchemas } from "../../src/modules/content/landing-content";
import type { z } from "zod";

type LandingContentInput<K extends LandingSectionKey> = z.input<(typeof landingContentSchemas)[K]>;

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

/**
 * Nội dung nháp các section – lấy nguyên văn từ docs/microcopy.md (Phase 1, đã duyệt).
 * Chỉ dựa trên nghiệp vụ đã chốt: KHÔNG có nguồn gốc, chứng nhận, nhiệt độ/hạn bảo quản, vùng giao.
 * Admin sửa được ở Phase 5; chủ kinh doanh duyệt câu chữ trước go-live.
 */
export const LANDING_CONTENT_SEED: { [K in LandingSectionKey]: LandingContentInput<K> } = {
  hero: {
    eyebrow: "Đặc sản Gà Đông Tảo",
    title: "Gà Đông Tảo trang trọng cho mỗi món quà biếu",
    titleEmphasis: "trang trọng",
    description:
      "Gà biếu sống, gà ủ muối, chân gà ủ muối và chân gà tươi – giá niêm yết rõ ràng. Nhận gà sống hoặc để chúng tôi làm thịt hộ miễn phí, hút chân không nguyên con.",
    primaryCtaLabel: "Tư vấn & đặt hàng",
    secondaryCtaLabel: "Xem sản phẩm",
    highlights: ["Giá niêm yết minh bạch", "Làm thịt hộ miễn phí", "Nhân viên gọi xác nhận trước khi giao"],
  },
  about: {
    eyebrow: "Giới thiệu",
    title: "Gà Đông Tảo – đặc sản được chọn làm quà biếu",
    points: [
      {
        title: "Điểm khác biệt",
        body: "4 nhóm sản phẩm rõ ràng, giá niêm yết, làm thịt hộ miễn phí – làm sạch, không chế biến, hút chân không nguyên con.",
      },
    ],
    origin: { confirmed: false },
  },
  products: {
    eyebrow: "Sản phẩm",
    title: "Bốn lựa chọn Gà Đông Tảo",
    description:
      "Giá niêm yết. Nhân viên sẽ gọi xác nhận giá, phí vận chuyển và khả năng giao trước khi chuẩn bị hàng.",
  },
  butcher_service: { eyebrow: "Dịch vụ dành cho Gà Đông Tảo biếu", title: "Làm thịt hộ miễn phí" },
  origin_process: {
    eyebrow: "Nguồn gốc & quy trình",
    title: "Từ lựa chọn đến sơ chế",
    tabs: [],
  },
  packaging: {
    eyebrow: "Đóng gói & bảo quản",
    title: "Mỗi loại sản phẩm, một cách bảo quản riêng",
    description: "Phân biệt rõ sản phẩm sống, tươi/đã sơ chế và đã chế biến.",
    columns: [
      { title: "Gà sống", badge: "Sống", appliesTo: "Gà Đông Tảo biếu – nhận gà sống" },
      {
        title: "Tươi & đã sơ chế",
        badge: "Bảo quản lạnh",
        appliesTo: "Gà làm thịt hộ · Chân gà tươi",
        packaging: "Gà làm thịt hộ: hút chân không nguyên con, không chặt nhỏ.",
      },
      { title: "Ủ muối", badge: "Đã chế biến", appliesTo: "Gà ủ muối · Chân gà ủ muối" },
    ],
    policyTitle: "Chính sách vận chuyển",
    policyBody:
      "Không phải mọi địa chỉ đều giao được mọi sản phẩm. Nhân viên sẽ xác nhận khả năng giao, đơn vị vận chuyển và phí vận chuyển khi gọi lại cho bạn.",
  },
  reasons: {
    eyebrow: "Lý do lựa chọn",
    title: "Rõ ràng từ lúc đặt đến lúc nhận",
    items: [
      {
        icon: "tag",
        title: "Giá niêm yết minh bạch",
        body: "Giá từng sản phẩm hiển thị công khai trên trang.",
      },
      {
        icon: "gift",
        title: "Làm thịt hộ miễn phí",
        body: "Phí dịch vụ 0đ cho Gà Đông Tảo biếu khi bạn chọn làm thịt hộ.",
      },
      {
        icon: "vacuum",
        title: "Hút chân không nguyên con",
        body: "Làm sạch, không chế biến, không chặt nhỏ – giữ nguyên con để biếu tặng.",
      },
      {
        icon: "phone",
        title: "Xác nhận trước khi giao",
        body: "Nhân viên gọi xác nhận thông tin, khả năng giao và phí vận chuyển.",
      },
      {
        icon: "user",
        title: "Đặt hàng đơn giản",
        body: "Gọi điện, nhắn Zalo hoặc gửi form – không cần tạo tài khoản.",
      },
      {
        icon: "box",
        title: "Bốn lựa chọn rõ ràng",
        body: "Sống, tươi, ủ muối – mỗi loại có thông tin bảo quản riêng.",
      },
    ],
  },
  gallery: { eyebrow: "Hình ảnh thực tế", title: "Sản phẩm, đóng gói và giao hàng" },
  faq: { eyebrow: "Hỏi đáp", title: "Câu hỏi thường gặp" },
  order_form: {
    eyebrow: "Đặt hàng",
    title: "Gửi yêu cầu, chúng tôi gọi lại xác nhận",
    description:
      "Bạn chưa cần thanh toán. Nhân viên sẽ liên hệ để xác nhận giá, phí vận chuyển và khả năng giao hàng.",
    steps: [
      "Chọn sản phẩm, số lượng và hình thức nhận.",
      "Để lại tên, số điện thoại và địa chỉ giao.",
      "Nhân viên gọi xác nhận trước khi chuẩn bị hàng.",
    ],
  },
};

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
] as const satisfies readonly { key: LandingSectionKey; sortOrder: number; isVisible: boolean }[];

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

/** Giá trị mặc định khi tạo mới (chủ kinh doanh đã cung cấp). Không ghi đè giá trị đã có trong DB. */
export const SITE_SETTING_DEFAULTS: Partial<Record<string, string>> = {
  brand_name: "Trại Gà Lý Nhi",
};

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
