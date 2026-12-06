# Tự động ghi đơn hàng vào Google Trang tính – D-052

Mỗi khi khách gửi yêu cầu đặt hàng trên website, hệ thống tự thêm **1 dòng** vào Trang tính của chủ:

| Cột | Ví dụ |
|---|---|
| Mã yêu cầu | GDT-… |
| Thời gian | 2026-12-06 14:30 (giờ Việt Nam) |
| Khách hàng, Số điện thoại | Nguyễn Văn A, 0912345678 |
| Địa chỉ, Phường/Xã, Quận/Huyện, Tỉnh/Thành | |
| Sản phẩm | Mỗi dòng hàng một dòng trong ô, ví dụ `Gà Đông Tảo biếu – … × 2 con (Làm thịt hộ)` |
| Tạm tính (đ) | Tổng theo giá niêm yết lúc đặt. Nếu có sản phẩm chưa có giá thì ghi "Chưa đủ giá" |
| Ghi chú khách, Nguồn, Xem trong Admin | |

**Lưu ý dữ liệu cá nhân:** Trang tính chứa tên, SĐT và địa chỉ khách (chủ đã đồng ý, xem D-052). Chỉ chia sẻ Trang tính cho người cần xử lý đơn. Không bật "Bất kỳ ai có đường liên kết".

**Thông tin thêm:**
- Đơn do nhân viên tạo tay trong Admin không ghi vào Trang tính.
- Gửi lỗi (mất mạng, Google tạm lỗi) thì hệ thống tự gửi lại tối đa 5 lần, và mỗi mã đơn chỉ có 1 dòng.
- Đổi trạng thái đơn trong Admin không cập nhật Trang tính. Admin vẫn là nơi quản lý chính.

## Cài đặt (chủ tự làm bằng tài khoản Google của mình, khoảng 10 phút)

### 1. Tạo khóa bí mật

Chạy lệnh dưới trong thư mục dự án, rồi chép chuỗi in ra:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

### 2. Tạo Trang tính và Apps Script

1. Mở https://sheets.new và đặt tên, ví dụ "Đơn hàng Trại Gà Lý Nhi".
2. Chọn **Tiện ích mở rộng → Apps Script**.
3. Xóa nội dung có sẵn, dán toàn bộ file [`docs/google-sheets/apps-script.gs`](google-sheets/apps-script.gs).
4. Ở dòng `const SECRET = '…'`, thay `DAN_GOOGLE_SHEETS_SECRET_VAO_DAY` bằng khóa ở bước 1, rồi bấm **Lưu**.

### 3. Triển khai Web App

1. Bấm **Triển khai → Tùy chọn triển khai mới**. Ở biểu tượng bánh răng, chọn **Ứng dụng web**, rồi đặt:
   - **Thực thi với tư cách:** Tôi (tài khoản của chủ)
   - **Người có quyền truy cập:** Bất kỳ ai

     Website gửi dữ liệu không qua đăng nhập Google, nên phải chọn "Bất kỳ ai". Khóa bí mật bảo vệ Web App: ai không có khóa thì bị từ chối.
2. Bấm **Triển khai**, cấp quyền khi Google hỏi. Google có thể cảnh báo "ứng dụng chưa được xác minh", vì script do chính chủ viết. Khi đó chọn *Nâng cao → Đi tới … (không an toàn)*.
3. Chép **URL ứng dụng web**, có dạng `https://script.google.com/macros/s/…/exec`.
4. Kiểm tra: mở URL đó trong trình duyệt. Nếu thấy `{"ok":true,…}` là script đã chạy.

### 4. Cấu hình website

Thêm 2 biến:

```
GOOGLE_SHEETS_WEBHOOK_URL=https://script.google.com/macros/s/…/exec
GOOGLE_SHEETS_SECRET=<khóa ở bước 1>
```

- **Chạy trên máy:** thêm vào `.env`, rồi khởi động lại server.
- **Cloudflare:** thêm vào `.env.cloud`, rồi đặt làm Secret trên Cloudflare (Settings → Variables and Secrets) và deploy lại.

Sau đó gửi thử 1 yêu cầu đặt hàng trên website. Vài giây sau, trang "Đơn hàng" sẽ có dòng mới.

### Sửa script sau này

Sau khi sửa code Apps Script, cần **Triển khai → Quản lý các bản triển khai → Sửa (bút chì) → Phiên bản: Mới → Triển khai** để giữ nguyên URL. Nếu tạo bản triển khai mới, URL sẽ đổi và phải cập nhật lại biến `GOOGLE_SHEETS_WEBHOOK_URL`.

## Khi không thấy dòng mới

Log server có dòng `notify.failed` (kênh `GOOGLE_SHEET`). Trên Cloudflare, xem ở Workers → Logs. Nguyên nhân cụ thể nằm trong DB, bảng `notification_outbox`, cột `last_error`:

| Lỗi | Cách xử lý |
|---|---|
| "kiểm tra Web App đã đặt quyền truy cập 'Bất kỳ ai'" | Sửa quyền truy cập ở bước 3 |
| "sai GOOGLE_SHEETS_SECRET" | Khóa trong script và trên website phải giống hệt nhau |
| "lỗi trong Apps Script" | Mở Apps Script → **Lần thực thi** để xem chi tiết |
