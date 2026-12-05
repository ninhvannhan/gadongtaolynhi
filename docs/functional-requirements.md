# Functional Requirements

> Phase 0 – Discovery · DRAFT. Mức ưu tiên: **M** = Must (MVP), **S** = Should (MVP nếu kịp), **C** = Could (sau MVP).

## 1. Public – Landing Page (`/`)

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-L01 | Header sticky: logo, menu anchor (Sản phẩm, Giới thiệu, Quy trình, Liên hệ), nút Gọi, nút Đặt hàng | M |
| FR-L02 | Hero: ảnh nổi bật, tiêu đề (H1 duy nhất), mô tả ngắn, CTA "Xem sản phẩm" (cuộn `#san-pham`), CTA "Tư vấn / Đặt hàng" (cuộn `#dat-hang`) | M |
| FR-L03 | Section Giới thiệu: Gà Đông Tảo là gì, giá trị, điểm khác biệt, nguồn gốc **đã xác minh** (ẩn khối nguồn gốc nếu chưa có dữ liệu) | M |
| FR-L04 | Section Sản phẩm: 4 card (ảnh, tên, mô tả ngắn, giá, quy cách, nút Xem chi tiết, nút Đặt hàng). Dữ liệu từ DB | M |
| FR-L05 | Nút "Đặt hàng" trên card → cuộn tới form và **chọn sẵn** sản phẩm đó | M |
| FR-L06 | Section Làm thịt hộ miễn phí: thông điệp chính + quy trình 6 bước có hình | M |
| FR-L07 | Section Nguồn gốc & quy trình (ẩn phần chưa có dữ liệu) | M |
| FR-L08 | Section Đóng gói & bảo quản: phân biệt sống / tươi / chế biến; chính sách vận chuyển (chỉ hiển thị nội dung Admin đã nhập) | M |
| FR-L09 | Section Lý do lựa chọn: các lợi ích Admin cấu hình | M |
| FR-L10 | Section Hình ảnh thực tế: gallery theo nhóm; phản hồi khách hàng **chỉ** khi Admin nhập phản hồi thật (có ghi nguồn/ngày) | M |
| FR-L11 | Section FAQ: accordion, dữ liệu từ DB, có FAQPage structured data khi nội dung đã duyệt | M |
| FR-L12 | Section Form đặt hàng | M |
| FR-L13 | Footer: thương hiệu, hotline, Zalo, địa chỉ, chính sách, pháp lý, mạng xã hội – tự ẩn mục trống | M |
| FR-L14 | Thanh CTA cố định trên mobile: Gọi · Zalo · Đặt hàng | M |
| FR-L15 | Thứ tự/ẩn-hiện section cấu hình được trong Admin | S |

## 2. Public – Trang nội dung SEO

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-P01 | 4 trang sản phẩm `/san-pham/[slug]`: ảnh, mô tả chi tiết, giá, quy cách, bảo quản, vận chuyển, FAQ riêng, breadcrumb, CTA về form / Gọi / Zalo. **Không giỏ hàng** | M |
| FR-P02 | Trang sản phẩm Gà biếu sống hiển thị rõ 2 hình thức nhận + quy cách làm thịt hộ | M |
| FR-P03 | Trang `/gioi-thieu`, `/nguon-goc-ga-dong-tao`, `/quy-trinh-so-che`, `/bao-quan-ga-dong-tao`, `/lien-he` – nội dung từ Admin | S |
| FR-P04 | `/tin-tuc`, `/tin-tuc/[slug]` – danh sách & chi tiết bài viết | C (khi được phê duyệt) |
| FR-P05 | Trang nội dung chưa có nội dung đã duyệt → trả 404 hoặc `noindex` (không xuất bản trang rỗng) | M |
| FR-P06 | Trang cảm ơn `/cam-on?ma=...` hiển thị mã yêu cầu, bước tiếp theo, nút Gọi/Zalo; `noindex` | M |

## 3. Form đặt hàng

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-F01 | Trường: Họ tên*, SĐT*, Sản phẩm*, Số lượng*, Hình thức nhận (điều kiện), Tỉnh/Thành*, Phường/Xã, Địa chỉ chi tiết*, Ghi chú | M |
| FR-F02 | Hình thức nhận chỉ hiện khi chọn Gà biếu sống; 2 lựa chọn: "Nhận gà sống", "Làm thịt hộ miễn phí". **Không chọn sẵn** – khách phải chọn chủ động | M |
| FR-F03 | Chọn "Làm thịt hộ" → hiển thị: "Làm sạch, không chế biến, hút chân không nguyên con, không chặt nhỏ." + "Phí dịch vụ: 0đ" | M |
| FR-F04 | Hiển thị giá tham khảo của sản phẩm đã chọn + ghi chú "Nhân viên sẽ liên hệ xác nhận giá, phí vận chuyển và khả năng giao" | M |
| FR-F05 | Phường/Xã: danh sách phụ thuộc Tỉnh/Thành từ dữ liệu địa giới cấu hình. Bắt buộc hay không: `[CẦN XÁC NHẬN]` – đề xuất bắt buộc nếu dữ liệu địa giới đầy đủ | M |
| FR-F06 | Validate client (React Hook Form + Zod) và **server** (cùng schema Zod) | M |
| FR-F07 | SĐT Việt Nam: chuẩn hóa về dạng `0xxxxxxxxx`, chấp nhận `+84`/`84` | M |
| FR-F08 | Chống spam: honeypot, thời gian điền tối thiểu, rate limit theo IP + SĐT, (tùy chọn) Cloudflare Turnstile | M |
| FR-F09 | Ô đồng ý xử lý dữ liệu cá nhân + link chính sách bảo mật | M `[CẦN XÁC NHẬN nội dung chính sách]` |
| FR-F10 | Trạng thái: idle / submitting (khóa nút) / error (thông báo cụ thể theo trường) / success (chuyển trang cảm ơn) | M |
| FR-F11 | Lưu UTM, referrer, landing page, product được chọn từ đâu (card/hero/trang sản phẩm) | M |
| FR-F12 | Chống gửi trùng (idempotency key cho mỗi phiên form) | S |
| FR-F13 | Cảnh báo mềm khi địa chỉ thuộc vùng chưa xác nhận giao cho nhóm vận chuyển của sản phẩm | S |

## 4. CTA

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-C01 | Gọi điện: `tel:` từ `site_settings.hotline`. Nếu chưa có hotline → ẩn nút (không CTA giả) | M |
| FR-C02 | Zalo: link `https://zalo.me/...` từ `site_settings.zalo_url`. Chưa có → ẩn | M |
| FR-C03 | Đặt hàng: cuộn tới `#dat-hang` (landing) hoặc chuyển `/#dat-hang?sp=slug` (trang con) | M |
| FR-C04 | Mọi CTA bắn event tracking (xem `conversion-tracking.md`) | M |

## 5. Admin – Xác thực & phân quyền

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-A01 | Đăng nhập email + mật khẩu (argon2id), session cookie httpOnly | M |
| FR-A02 | Rate limit + khóa tạm thời sau N lần sai | M |
| FR-A03 | Vai trò: `OWNER`, `ADMIN`, `STAFF`, `EDITOR` (xem ma trận ở `security-backup.md`) | M |
| FR-A04 | Quản lý người dùng (OWNER/ADMIN): tạo, khóa, đổi vai trò, reset mật khẩu | M |
| FR-A05 | Đổi mật khẩu; đăng xuất mọi phiên | M |
| FR-A06 | 2FA TOTP | C |

## 6. Admin – Quản lý yêu cầu

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-I01 | Danh sách: lọc theo trạng thái, sản phẩm, hình thức nhận, nguồn, nhân viên, khoảng ngày; tìm theo mã/tên/SĐT; phân trang | M |
| FR-I02 | Chi tiết: toàn bộ trường ở mục VII.2 của brief, snapshot giá, UTM, lịch sử | M |
| FR-I03 | Đổi trạng thái theo state machine hợp lệ, bắt buộc ghi chú khi CANCELLED | M |
| FR-I04 | Gán nhân viên phụ trách | M |
| FR-I05 | Ghi chú nội bộ (không hiển thị cho khách) | M |
| FR-I06 | Sửa thông tin yêu cầu sau khi gọi khách (số lượng, địa chỉ, hình thức nhận) – có audit, giữ giá snapshot gốc | S |
| FR-I07 | Nút gọi / mở Zalo nhanh tới SĐT khách | S |
| FR-I08 | Xuất CSV | S |
| FR-I09 | Đánh dấu "đã xác nhận khả năng giao" trước khi CONFIRMED | M |

## 7. Admin – Quản lý sơ chế (đơn làm thịt hộ)

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-S01 | Với dòng `BUTCHER`: theo dõi bước `WAITING → BUTCHERING → CLEANED → WAITING_VACUUM → VACUUM_SEALED` | M |
| FR-S02 | Không có bước chế biến / chặt nhỏ / tẩm ướp | M |
| FR-S03 | Phí luôn hiển thị 0đ, không có trường nhập phí | M |
| FR-S04 | Inquiry chỉ chuyển `PROCESSING → PACKING` khi mọi dòng BUTCHER đã `VACUUM_SEALED` | M |

## 8. Admin – Nội dung

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-CM01 | Sửa 4 sản phẩm: tên, giá, đơn vị giá, mô tả ngắn/dài, quy cách, ảnh (upload S3), bảo quản, vận chuyển, ẩn/hiện, thứ tự | M |
| FR-CM02 | Banner/Hero: tiêu đề, mô tả, ảnh, CTA text | M |
| FR-CM03 | Nội dung từng section landing (dạng form có cấu trúc, không phải page builder) | M |
| FR-CM04 | FAQ: thêm/sửa/xóa/sắp xếp/ẩn | M |
| FR-CM05 | Thông tin liên hệ & doanh nghiệp: tên, hotline, Zalo, địa chỉ, giờ làm việc, MXH, pháp lý, khu vực phục vụ | M |
| FR-CM06 | SEO metadata cho từng trang: title, description, OG image, canonical, noindex | M |
| FR-CM07 | Thư viện ảnh (media) + alt text bắt buộc | M |
| FR-CM08 | Bài viết (articles): soạn thảo Markdown/rich text tối giản, nháp/xuất bản | C |
| FR-CM09 | Trang chính sách (bảo mật, vận chuyển, đổi trả) | M (nội dung do chủ cung cấp) |
| FR-CM10 | Cờ "Đã xác nhận bởi chủ kinh doanh" cho thông tin nhạy cảm (nguồn gốc, bảo quản, nhiệt độ) – chưa xác nhận thì không xuất bản | S |

## 9. Admin – Vận chuyển

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-SH01 | Cấu hình vùng giao theo Tỉnh/Thành × nhóm vận chuyển: `SUPPORTED` / `CONTACT` / `NOT_SUPPORTED` + ghi chú | S |
| FR-SH02 | Hiển thị gợi ý vùng giao trên chi tiết inquiry cho nhân viên | S |

## 10. Admin – Báo cáo

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-R01 | Thẻ số: tổng, mới, đã xác nhận, hoàn thành, hủy (theo khoảng ngày) | M |
| FR-R02 | Số yêu cầu theo nguồn (Google Organic, Facebook Ads, Zalo, Direct, Referral, UTM campaign) | M |
| FR-R03 | Tỷ lệ chuyển đổi = số inquiry từng đạt CONFIRMED / tổng inquiry (cùng kỳ) | M |
| FR-R04 | Theo sản phẩm, theo hình thức nhận | S |

## 11. Thông báo

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-N01 | Khi có inquiry mới: gửi thông báo cho Admin qua kênh cấu hình (Email SMTP và/hoặc Telegram bot) – `[CẦN XÁC NHẬN kênh]` | M |
| FR-N02 | Thông báo không chặn việc lưu inquiry (gửi sau khi commit, lỗi chỉ ghi log + retry) | M |
| FR-N03 | Không gửi SMS/Zalo OA cho khách trong MVP | — |

## 12. Yêu cầu phi chức năng

| ID | Yêu cầu |
|---|---|
| NFR-01 | Mobile-first, responsive 360px → 1440px+ |
| NFR-02 | Lighthouse mục tiêu: Perf 90+, SEO 95+, A11y 90+, BP 90+ (**mục tiêu kiểm thử**, chỉ báo cáo sau khi đo) |
| NFR-03 | Core Web Vitals: LCP < 2.5s, INP < 200ms, CLS < 0.1 trên mobile 4G mô phỏng |
| NFR-04 | WCAG 2.2 AA cho màu chữ, focus, label form |
| NFR-05 | TypeScript strict; business logic không nằm trong component UI |
| NFR-06 | Log có cấu trúc, không log dữ liệu cá nhân đầy đủ (che SĐT) |
| NFR-07 | Backup DB hàng ngày, lưu ngoài máy chủ, có quy trình restore đã thử |

## 13. Truy vết với tiêu chí nghiệm thu (mục XVI)

| # | Tiêu chí | FR |
|---|---|---|
| 1 | Đúng 4 nhóm sản phẩm | FR-L04, BR-P05 |
| 2 | Không có Kê gà | Test tự động "no-ke-ga" |
| 3 | Cao cấp, responsive | NFR-01, `landing-page-ux-ui.md` |
| 4 | Giá & thông tin | FR-L04, FR-P01 |
| 5–6 | CTA gọi, Zalo | FR-C01, FR-C02 |
| 7–8 | Form, lựa chọn sống/làm thịt | FR-F01..F03 |
| 9–10 | Lưu đúng quy cách, phí 0 | BR-B03, BR-B05 |
| 11–12 | Admin quản lý, trạng thái | FR-I01..I09 |
| 13–14 | Quản lý sản phẩm, nội dung | FR-CM01..CM07 |
| 15–16 | SEO metadata, sitemap, robots | FR-CM06, `seo-strategy.md` |
| 17 | Tracking | `conversion-tracking.md` |
| 18 | Chống spam | FR-F08 |
| 19 | Bảo vệ Admin | FR-A01..A05 |
| 20 | Backup/restore | NFR-07, `security-backup.md` |
