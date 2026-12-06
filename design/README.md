# Prototype UX/UI – Phase 1

Prototype HTML tĩnh để **duyệt thiết kế** trước khi code nghiệp vụ. Đây **không** phải code production: Phase 3 sẽ dựng lại bằng Next.js + Tailwind + shadcn/ui, dùng chung design tokens.

## Cách xem

```powershell
node design/serve.mjs
```

Mở http://localhost:4173. Để xem trên điện thoại thật trong cùng mạng Wi-Fi, server cần lắng nghe trên mọi địa chỉ (hiện chỉ `127.0.0.1` – đổi khi cần).

## Nội dung

| File | Mô tả |
|---|---|
| `index.html` | Mục lục + xem nhanh mobile/desktop + checklist quyết định |
| `landing.html` | Landing Page hi-fi 12 section, form tương tác, CTA mobile |
| `product.html` | Trang sản phẩm mẫu (Gà Đông Tảo biếu sống) |
| `order-multi.html` | Đề xuất: nhiều loại giá + chọn nhiều sản phẩm (số liệu minh họa) |
| `bang-gia-dat-hang.html` | Bảng giá gộp chọn hàng + form nhận hàng + trang sản phẩm – dữ liệu thật từ bảng giá 06/12/2026 |
| `logo.html` | Logo Trại Gà Lý Nhi: biểu tượng, logo ngang nền sáng/tối, cỡ favicon 16–48px |
| `form-states.html` | 8 trạng thái form |
| `cam-on.html` | Trang cảm ơn |
| `admin.html` | Admin: đăng nhập, tổng quan, danh sách/chi tiết yêu cầu, sơ chế, sửa sản phẩm, nội dung, cài đặt (điều hướng bằng `#hash`) |
| `styleguide.html` | Design system: màu + tương phản WCAG, font, nút, form, thông báo, icon |
| `wireframe.html` | Wireframe lo-fi mobile/desktop |
| `assets/tokens.css` | Design tokens (màu, chữ, khoảng cách, bo góc, bóng) |
| `assets/prototype.css`, `admin.css` | Component prototype |
| `assets/prototype.js` | Tương tác tối thiểu + mô phỏng tracking (`window.dataLayer`, không có dữ liệu cá nhân) |

## Quy ước

- **Chú thích review** (nền vàng ✎): bật/tắt bằng nút góc trái dưới. Ghi lý do thiết kế, quy tắc nghiệp vụ, câu hỏi mở.
- `[…]` / ô vàng: thông tin chờ chủ kinh doanh cung cấp. Trên production các mục trống **tự ẩn**.
- Ảnh: khối giữ chỗ có mã (H-01, P-02…) khớp [docs/photo-shot-list.md](../docs/photo-shot-list.md). Không dùng ảnh AI/ảnh mạng.
- Giá: “Chờ cập nhật” – chưa có giá thật.
- Dữ liệu Admin là **dữ liệu mẫu** (“Khách mẫu 01”, SĐT đã che).
- Font tải từ Google Fonts chỉ trong prototype; production tự host qua `next/font`.
