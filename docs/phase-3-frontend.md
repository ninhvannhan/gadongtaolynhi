# Phase 3 – Frontend (kết quả)

> Trạng thái: **chờ demo local**. Chạy theo README → mục "Chạy local", đặt `CONTENT_PREVIEW=true` để thấy sản phẩm/nội dung nháp.

## 1. Đã làm

| Hạng mục | Vị trí | Ghi chú |
|---|---|---|
| Design tokens (Tailwind v4 `@theme`) | `src/app/globals.css` | Màu, font, cỡ chữ, bóng theo `design/` (Phase 1) |
| Component UI | `src/components/ui` | Button, Badge kiểu shadcn/ui (cva + radix-ui) |
| Layout | `src/app/(site)/layout.tsx` | Skip link, Header (menu mobile), Footer, thanh CTA mobile, banner xem trước |
| Landing | `src/app/(site)/page.tsx`, `src/components/landing` | Section theo thứ tự & bật/tắt trong DB (`landing_sections`); section thiếu nội dung tự ẩn; menu chỉ trỏ tới section đang hiện |
| Form đặt hàng | `src/components/inquiry/inquiry-form.tsx` | RHF + Zod (dùng chung schema với API); 1 sản phẩm/lần (D-008); hình thức nhận không chọn sẵn (D-014); tỉnh → phường/xã từ API; chống spam (honeypot, thời gian, idempotency key) |
| Trang cảm ơn | `/cam-on?ma=…` | Mã yêu cầu + nút sao chép, bước tiếp theo, noindex |
| Trang sản phẩm | `/san-pham/[slug]` | Giá, 2 hình thức nhận (Gà biếu sống), bảng thông tin, FAQ sản phẩm, sản phẩm khác, CTA đặt hàng chọn sẵn sản phẩm |
| Trang nội dung | `/[slug]` | Chỉ trang đã xuất bản, có nội dung (và đã được chủ xác nhận nếu cần); nội dung là văn bản thuần, không HTML |
| SEO | `src/lib/seo.ts`, `sitemap.ts`, `robots.ts`, `not-found.tsx` | Metadata + canonical, ghi đè từ `seo_metadata`; JSON-LD WebSite, FAQPage (chỉ FAQ đã xuất bản), BreadcrumbList; robots chặn toàn bộ khi `ROBOTS_ALLOW_INDEX=false`; `/san-pham` → `/#san-pham` (301) |
| Tracking | `src/lib/tracking.ts`, `cta-tracker.tsx` | `click_phone`, `click_zalo`, `click_order`, `form_start`, `form_error`, `form_submit` (chỉ sau khi server lưu thành công), `lead_success`, `view_item`; tự loại giá trị giống SĐT/email; nguồn khách (UTM, gclid/fbclid, referrer) gửi kèm form |

Quyết định mới: D-026 → D-031 trong [decision-log.md](decision-log.md).

## 2. Nguyên tắc nội dung đã áp dụng

- Không bịa: thương hiệu, hotline, Zalo, địa chỉ, giấy phép, chứng nhận, nguồn gốc, đánh giá. Thiếu dữ liệu → khối/nút tương ứng **tự ẩn** (vd chưa có hotline thì không có nút Gọi).
- Ảnh: chỉ khung placeholder ghi rõ "sẽ cập nhật ảnh thật". Không dùng ảnh AI.
- Văn bản marketing trong seed là **bản nháp** từ `microcopy.md`, chỉ chứa nghiệp vụ đã chốt; chủ duyệt/sửa ở Admin (Phase 5).
- Không có Kê gà Đông Tảo ở bất kỳ đâu (test `tests/no-ke-ga.test.ts` quét toàn bộ mã, seed, prototype).

## 3. Kiểm tra đã chạy

- `npm run check` (typecheck + lint + 124 test) – đạt. `prettier --check` – đạt. `next build` – đạt (mọi route dựng theo request).
- Trình duyệt 1280×800 và 375×812: Landing, menu mobile, thanh CTA mobile, không tràn ngang; form báo đủ lỗi khi gửi trống (gồm lỗi "hình thức nhận"); CTA "Làm thịt hộ" chỉ chọn sản phẩm và làm nổi bật nhóm hình thức nhận, **không** chọn hộ khách; trang sản phẩm, 404, sitemap, robots, redirect 301.
- dataLayer không chứa SĐT, tên, địa chỉ.

## 4. Chưa làm / phụ thuộc phase sau

| Việc | Lý do / phase |
|---|---|
| Gửi form thật (`POST /api/inquiries`) | Phase 4 – hiện gửi sẽ báo "Chưa gửi được yêu cầu", dữ liệu khách vẫn giữ trên form |
| Thư viện ảnh, ảnh sản phẩm thật, logo | Phase 5 (media) + buổi chụp ảnh |
| JSON-LD Product/Offer | Chờ ảnh thật và giá (Google yêu cầu ảnh) |
| JSON-LD Organization / LocalBusiness | Chờ thông tin thương hiệu đã xác nhận |
| GTM + banner đồng ý cookie | Chờ chốt D-013 và GTM ID |
| Dữ liệu phường/xã đầy đủ | Chờ nguồn chính thức (D-020); demo seed chỉ có 3 tỉnh/thành, chưa có phường/xã |
| Ô tỉnh/thành có tìm kiếm | D-031 |
| Markdown cho trang nội dung | Hiện là văn bản thuần chia đoạn; đổi khi Admin nội dung làm ở Phase 5 |
| E2E Playwright | Phase 6 (chưa tải trình duyệt Playwright) |

## 5. Cần chủ kinh doanh cung cấp / quyết định

1. Giá 4 sản phẩm; mô hình giá gà sống (theo con hay theo kg).
2. Tên thương hiệu, logo, hotline, link Zalo, địa chỉ, giờ làm việc, khu vực giao.
3. Ảnh thật (xem `photo-shot-list.md`).
4. Ô Phường/Xã có bắt buộc không (hiện: không bắt buộc, khách ghi trong địa chỉ chi tiết).
5. Nội dung trang chính sách (bảo mật, vận chuyển, đổi trả) – cần để có liên kết trong ô đồng ý.
6. D-013 (cookie/consent) và có gửi giá trị đơn (`value`) trong `lead_success` hay không.
