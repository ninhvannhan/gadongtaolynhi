# Conversion Tracking

> Phase 0 – DRAFT. ID tracking (GA4, GTM, Meta Pixel, GSC) do chủ kinh doanh tạo và nhập trong Admin. Đội dự án **không** tạo tài khoản thay.

## 1. Kiến trúc

- Một helper `lib/tracking.ts`: `track(event, params)` → đẩy vào `window.dataLayer` (GTM). GA4 và Meta Pixel cấu hình **trong GTM** (đề xuất) để chủ có thể thay đổi không cần deploy.
- Nếu không dùng GTM: helper gọi trực tiếp `gtag`/`fbq` (cấu hình chuyển đổi được trong code).
- Script chỉ nạp khi ID đã cấu hình; nạp `afterInteractive`/`lazyOnload` để không ảnh hưởng LCP.
- Môi trường local/staging: không nạp script, chỉ `console.debug` event.
- Consent: Việt Nam chưa bắt buộc cookie banner kiểu GDPR, nhưng quy định bảo vệ dữ liệu cá nhân yêu cầu thông báo – đề xuất banner thông báo đơn giản + Google Consent Mode `[CẦN XÁC NHẬN – D-013]`.

## 2. Danh sách event

| Event | Khi nào | Params (KHÔNG có dữ liệu cá nhân) | Meta Pixel tương ứng |
|---|---|---|---|
| `page_view` | Mỗi lần điều hướng (GA4 tự động / GTM History Change) | `page_path`, `page_title` | `PageView` |
| `view_item` | Xem trang sản phẩm hoặc card vào viewport ≥ 50% lần đầu (`[CẦN XÁC NHẬN – chỉ trang sản phẩm hay cả card]`) | `item_id` (product code), `item_name`, `price`, `currency: VND` | `ViewContent` |
| `click_phone` | Bấm mọi nút `tel:` | `cta_location` (header/hero/mobile_bar/footer/thank_you/product_page) | `Contact` |
| `click_zalo` | Bấm link Zalo | `cta_location` | `Contact` |
| `click_order` | Bấm nút Đặt hàng | `cta_location`, `item_id?` | — |
| `form_start` | Lần tương tác đầu với form (1 lần/phiên trang) | `item_id?` | — |
| `form_submit` | **Sau khi** API trả 201 (đã lưu DB) | `item_id` (các mã sản phẩm, cách nhau dấu phẩy), `service_type` (LIVE/BUTCHER/none, cách nhau dấu phẩy), `quantity` (tổng), `line_count` (số dòng) – D-047 | — |
| `lead_success` | Trang cảm ơn hiển thị với mã hợp lệ (chống nhân đôi khi reload bằng cờ sessionStorage) | `item_id`, `value` (giá tham khảo × số lượng – `[CẦN XÁC NHẬN có gửi value không]`), `currency` | `Lead` |
| `form_error` (bổ sung) | Validation/server lỗi | `error_type` (validation/rate_limited/server) | — |

Quy tắc bắt buộc:
- Không gửi `form_submit`/`lead_success` nếu backend chưa lưu thành công.
- Không gửi: tên, SĐT, địa chỉ, ghi chú, email, mã yêu cầu (mã không nhạy cảm nhưng không cần) vào GA4/Pixel/GTM.
- Không bật Enhanced Conversions / Advanced Matching (gửi SĐT băm) trong MVP. Nếu muốn bật sau → cần chủ quyết định + cập nhật chính sách bảo mật.

## 3. Đánh dấu chuyển đổi

- GA4 Key events: `lead_success`, `click_phone`, `click_zalo`.
- Meta: `Lead` làm sự kiện tối ưu cho chiến dịch.
- Google Ads (nếu chạy sau): import key event từ GA4.

## 4. Phân tích nguồn khách

Ở **phía server**, mỗi inquiry lưu `source` + UTM + click id (xem `api-specification.md` mục 7) để báo cáo trong Admin, độc lập với GA4 (chính xác cho số lead thật, không bị ad-blocker ảnh hưởng).

Quy ước UTM đề xuất cho chủ kinh doanh khi chạy quảng cáo:

| Kênh | utm_source | utm_medium | utm_campaign |
|---|---|---|---|
| Facebook Ads | facebook | paid_social | `{ten-chien-dich}` |
| Google Ads | google | cpc | `{ten-chien-dich}` |
| Zalo (chia sẻ, OA) | zalo | social / message | `{ten}` |
| Bài đăng Facebook tự nhiên | facebook | social | `{ten}` |

Cuộc gọi/Zalo chat không qua form: nhân viên tạo yêu cầu thủ công với source PHONE/ZALO_CHAT (D-011).

## 5. Kiểm thử tracking (Phase 6)

- GTM Preview + GA4 DebugView + Meta Pixel Helper.
- E2E Playwright: chặn API trả 500 → khẳng định không có `form_submit` trong `dataLayer`.
- Quét `dataLayer` khẳng định không chứa chuỗi giống SĐT (`/0\d{9}/`).
