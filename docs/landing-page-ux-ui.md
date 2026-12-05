# Landing Page – Định hướng UX/UI

> Phase 0 – DRAFT. Đây là **kế hoạch** UX/UI; design system, wireframe và mockup chi tiết sẽ làm ở Phase 1 và trình duyệt trước khi code.

## 1. Nguyên tắc thiết kế

1. **Quiet luxury** – sang trọng bằng khoảng trắng, typography và ảnh thật; không dùng hiệu ứng lòe loẹt, gradient chói, icon hoạt hình.
2. **Niềm tin trước, bán hàng sau** – thông tin rõ ràng: giá, quy cách, quy trình, cách đặt hàng. Không cam kết tuyệt đối.
3. **Một hành động chính mỗi màn hình** – CTA chính màu Bordeaux; CTA phụ dạng viền.
4. **Mobile-first** – thiết kế ở 375px trước; ngón tay cái chạm được mọi CTA chính.
5. **Nội dung trống → ẩn**, không hiển thị "Đang cập nhật" ra production.
6. **Chuyển động tiết chế** – chỉ fade/slide nhẹ ≤ 200ms, tôn trọng `prefers-reduced-motion`.

## 2. Bảng màu đề xuất (tinh chỉnh ở Phase 1)

| Token | Vai trò | HEX đề xuất | Ghi chú tương phản |
|---|---|---|---|
| `--color-bordeaux-700` | CTA chính, heading nhấn | `#6B1E2E` | Chữ trắng trên nền này ≈ 11:1 ✔ |
| `--color-bordeaux-900` | Header/footer nền đậm | `#3F0F1B` | |
| `--color-bordeaux-50` | Nền nhấn nhẹ | `#F7ECEE` | |
| `--color-gold-500` | Viền, đường kẻ, icon, badge | `#B8975A` | **Không** dùng cho chữ nhỏ trên nền kem (≈2.6:1 ✘) |
| `--color-gold-200` | Nền badge, highlight | `#EADDBE` | |
| `--color-cream-50` | Nền trang | `#FBF8F2` | |
| `--color-cream-100` | Nền section xen kẽ | `#F4EDE1` | |
| `--color-brown-900` | Chữ chính | `#2E211A` | Trên cream ≈ 15:1 ✔ |
| `--color-brown-600` | Chữ phụ | `#5C4A3E` | Trên cream ≈ 8:1 ✔ |
| `--color-gray-500` | Chữ ghi chú, viền | `#7A736C` | ≈ 4.6:1 ✔ (AA chữ thường) |
| `--color-success` / `--color-error` | Trạng thái form | `#2F6B3A` / `#A8261B` | |

Số đo tương phản là ước tính; Phase 1 sẽ kiểm tra lại bằng công cụ.

## 3. Typography

- **Heading:** serif có hỗ trợ tiếng Việt đầy đủ dấu – đề xuất *Playfair Display* hoặc *Lora* (chốt ở Phase 1 sau khi xem dấu tiếng Việt ở cỡ lớn).
- **Body/UI:** *Be Vietnam Pro* (thiết kế cho tiếng Việt).
- Tối đa 2 họ font, tự host qua `next/font` (subset `vietnamese` + `latin`, `display: swap`), không gọi Google Fonts runtime.
- Thang chữ fluid (`clamp`): H1 32→56px, H2 26→40px, H3 20→26px, body 16→18px, line-height body 1.6.

## 4. Lưới & khoảng cách

- Container tối đa 1200px; padding ngang 20px (mobile) / 32px (tablet) / 48px (desktop).
- Khoảng cách section: 64px mobile, 112px desktop.
- Thang spacing 4px. Bo góc nhỏ (6–10px) – tránh bo tròn quá mức kiểu template.
- Breakpoints: `sm 640`, `md 768`, `lg 1024`, `xl 1280`.

## 5. Thành phần UI chính

| Component | Ghi chú |
|---|---|
| `Button` (primary/secondary/ghost/icon) | shadcn/ui, tùy biến theo token |
| `ProductCard` | Ảnh tỉ lệ 4:3, badge loại (Sống/Tươi/Ủ muối), giá nổi bật, quy cách, 2 nút |
| `PriceTag` | Định dạng `1.250.000đ` + đơn vị (`/con`, `/kg`, `/hộp`…) từ DB |
| `ProcessStep` | Số thứ tự + ảnh + tiêu đề + mô tả 1 dòng |
| `TrustItem` | Icon line mảnh + tiêu đề + mô tả |
| `FaqAccordion` | Radix Accordion (shadcn), mở 1 mục |
| `InquiryForm` | Xem mục 7 |
| `MobileCtaBar` | Cố định đáy: Gọi · Zalo · Đặt hàng; ẩn khi form đang trong viewport |
| `ImagePlaceholder` | Nền kem + họa tiết mảnh + nhãn "Ảnh minh họa – sẽ thay ảnh thật" |

## 6. Wireframe từng section (mobile → desktop)

```
[1 HEADER – sticky, nền cream trong suốt → đặc khi cuộn]
 Logo | (desktop) Sản phẩm · Giới thiệu · Quy trình · Liên hệ | [☎ Gọi] [Đặt hàng]
 (mobile) Logo ............................ [☎] [☰]

[2 HERO]
 Desktop: 2 cột – trái: eyebrow nhỏ màu gold, H1, mô tả 2 dòng, [Xem sản phẩm] [Tư vấn / Đặt hàng]
                  phải: ảnh gà Đông Tảo lớn (LCP, priority, không lazy)
 Mobile:  ảnh trên (tỉ lệ 4:5), chữ dưới; 2 CTA full-width

[3 GIỚI THIỆU]  ảnh + 3 khối: Gà Đông Tảo là gì · Giá trị · Điểm khác biệt
                khối "Nguồn gốc đã xác minh" chỉ hiện khi Admin đã nhập & xác nhận

[4 SẢN PHẨM]    H2 + lưới card: mobile 1 cột (hoặc scroll ngang 1.1 card), tablet 2, desktop 4
                Gà biếu sống có badge "Làm thịt hộ miễn phí"

[5 LÀM THỊT HỘ MIỄN PHÍ – section nhấn, nền Bordeaux đậm, chữ cream, viền gold]
 "Làm thịt hộ miễn phí – Làm sạch – Không chế biến – Hút chân không nguyên con."
 6 bước: Chọn gà → Yêu cầu làm thịt hộ → Làm sạch → Hút chân không nguyên con → Bảo quản lạnh → Bàn giao vận chuyển
 mobile: timeline dọc; desktop: 6 cột / 3×2
 Hộp "Không bao gồm": không tẩm ướp · không nấu chín · không chế biến · không chặt nhỏ
 CTA: [Đặt gà biếu – làm thịt hộ] → form chọn sẵn sản phẩm + BUTCHER? (xem lưu ý dưới)

[6 NGUỒN GỐC & QUY TRÌNH]  tabs/stepper: Lựa chọn · Chuẩn bị · Sơ chế + ảnh thực tế

[7 ĐÓNG GÓI & BẢO QUẢN]   3 cột so sánh: Sống | Tươi/Đã sơ chế | Ủ muối
                          mỗi cột: đóng gói, bảo quản, vận chuyển (chỉ dữ liệu đã xác nhận)

[8 LÝ DO LỰA CHỌN]        4–6 TrustItem do Admin nhập

[9 HÌNH ẢNH THỰC TẾ]      tab lọc: Sản phẩm · Đóng gói · Sơ chế · Giao hàng; lightbox nhẹ
                          Phản hồi khách hàng: chỉ hiện nếu có dữ liệu thật

[10 FAQ]                  accordion 10 câu

[11 FORM ĐẶT HÀNG]        desktop: 2 cột (trái: lời mời + Gọi/Zalo + cam kết quy trình; phải: form)
                          mobile: 1 cột

[12 FOOTER]               nền Bordeaux 900: thương hiệu, hotline, Zalo, địa chỉ, giờ làm việc,
                          chính sách, pháp lý, MXH – mục trống tự ẩn

[MOBILE CTA BAR]          [☎ Gọi] [Zalo] [Đặt hàng ▸]  – cao 56px, safe-area-inset-bottom
```

**Lưu ý nghiệp vụ:** CTA ở section 5 chỉ **chọn sẵn sản phẩm** Gà biếu sống và cuộn tới nhóm "Hình thức nhận"; có nên chọn sẵn "Làm thịt hộ" không? Brief yêu cầu "không tự động thay đổi lựa chọn" – đề xuất **không chọn sẵn**, chỉ highlight lựa chọn để khách tự bấm. `[CẦN XÁC NHẬN – Q-UX-01]`

## 7. UX form đặt hàng

- Thứ tự: Sản phẩm → (Hình thức nhận) → Số lượng → Họ tên → SĐT → Tỉnh/Thành → Phường/Xã → Địa chỉ → Ghi chú → Đồng ý chính sách → [Gửi yêu cầu đặt hàng].
  Lý do: chọn sản phẩm trước tạo cam kết nhẹ, tăng tỉ lệ hoàn thành.
- Sản phẩm: dạng **radio card** (ảnh nhỏ + tên + giá), không dùng dropdown.
- Hình thức nhận: 2 radio card lớn; chọn "Làm thịt hộ" mở hộp mô tả quy cách + "Phí dịch vụ: 0đ".
- Số lượng: stepper −/+ (min 1, max cấu hình, mặc định 1) + đơn vị.
- SĐT: `inputmode="tel"`, `autocomplete="tel"`. Họ tên `autocomplete="name"`. Địa chỉ `autocomplete="street-address"`.
- Tỉnh/Thành, Phường/Xã: combobox có tìm kiếm (gõ không dấu vẫn tìm được).
- Tóm tắt trước nút gửi: sản phẩm × số lượng, giá tham khảo, hình thức nhận, "Phí làm thịt hộ: 0đ", câu "Nhân viên sẽ gọi xác nhận giá, phí vận chuyển và khả năng giao hàng. Bạn chưa phải thanh toán."
- Trạng thái:
  - **Loading:** nút disable + spinner + chữ "Đang gửi…".
  - **Error trường:** chữ đỏ dưới trường, `aria-describedby`, focus trường lỗi đầu tiên.
  - **Error hệ thống:** banner + gợi ý Gọi/Zalo; dữ liệu đã nhập được giữ (sessionStorage, không lưu SĐT lâu dài).
  - **Success:** chuyển `/cam-on` – mã yêu cầu lớn, nút sao chép mã, bước tiếp theo, Gọi/Zalo.

## 8. Ảnh

- Ảnh thật do chủ kinh doanh cung cấp; tỉ lệ chuẩn: Hero 4:5 (mobile) / 3:2 (desktop), card 4:3, gallery 1:1 & 4:3, OG 1200×630.
- Danh sách ảnh cần chụp (shot list) sẽ đưa trong Phase 1.
- Placeholder: không dùng ảnh stock/AI mô phỏng gà thật; dùng khối màu + họa tiết + nhãn.
- `next/image`, AVIF/WebP, `sizes` đúng, lazy trừ ảnh Hero.

## 9. Accessibility

- Mục tiêu WCAG 2.2 AA: tương phản, focus ring rõ (gold 2px + offset), target ≥ 44×44px.
- Mọi ảnh có alt mô tả (Admin bắt buộc nhập alt).
- Accordion, tabs, combobox dùng Radix (ARIA chuẩn).
- Skip link "Bỏ qua tới nội dung".

## 10. Admin UX

- Giao diện shadcn/ui trung tính, ưu tiên tốc độ thao tác; dùng tốt trên điện thoại (nhân viên hay xem đơn bằng mobile).
- Danh sách yêu cầu: bảng (desktop) / thẻ (mobile), badge màu theo trạng thái, nút gọi nhanh.
- Chi tiết yêu cầu: cột trái thông tin khách & sản phẩm; cột phải: trạng thái (nút "Chuyển sang …" chỉ hiện bước hợp lệ), sơ chế, lịch sử timeline.
- Form sửa nội dung: xem trước (preview) trang public trước khi lưu – `S`.

## 11. Sản phẩm bàn giao Phase 1 (để review)

1. Design tokens + style guide (màu, chữ, spacing, component).
2. Wireframe lo-fi toàn trang (mobile + desktop).
3. Mockup hi-fi Landing Page desktop + mobile.
4. Mockup form đặt hàng (đủ các trạng thái) + trang cảm ơn.
5. Mockup 1 trang sản phẩm.
6. Mockup Admin: đăng nhập, danh sách, chi tiết yêu cầu, sửa sản phẩm, dashboard.
7. Shot list ảnh cần chụp.

Hình thức trình bày: xem `implementation-roadmap.md` mục Phase 1 (`[CẦN XÁC NHẬN – Figma hay prototype HTML]`).
