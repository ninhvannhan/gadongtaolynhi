# Phase 5 – Admin (kết quả)

> Trạng thái: **✅ Đã duyệt 2026-12-05** (tag `phase-5-approved`). Chạy theo README → "Chạy local", tạo tài khoản demo bằng
> `npm run db:seed:demo-users`, mở http://localhost:3000/admin.

## 1. Màn hình đã có

| Mục | Đường dẫn | Ai dùng |
|---|---|---|
| Đăng nhập, đổi mật khẩu, đăng xuất mọi thiết bị | `/admin/dang-nhap`, `/admin/tai-khoan` | Tất cả |
| Tổng quan (số liệu 7/30/90 ngày, yêu cầu mới nhất) | `/admin` | Tất cả (Biên tập: lối tắt nội dung) |
| Yêu cầu đặt hàng: lọc, tìm theo mã/tên/SĐT, phân trang | `/admin/yeu-cau` | Chủ, Quản trị, Nhân viên |
| Chi tiết yêu cầu: gọi/Zalo, nhận xử lý/gán, xác nhận giao, chuyển trạng thái, hủy có lý do, ghi chú nội bộ, lịch sử | `/admin/yeu-cau/{mã}` | Chủ, Quản trị, Nhân viên |
| Sơ chế làm thịt hộ: 5 bước Chờ → Đang làm thịt → Đã làm sạch → Chờ hút chân không → Đã hút chân không | trong chi tiết yêu cầu | Chủ, Quản trị, Nhân viên |
| Tạo yêu cầu từ điện thoại/Zalo (D-011) | `/admin/yeu-cau/tao-moi` | Chủ, Quản trị, Nhân viên |
| Xuất CSV theo bộ lọc | nút "Xuất CSV" ở danh sách | Chủ, Quản trị |
| Sản phẩm (4 sản phẩm cố định): nội dung, giá, hiển thị, bảo quản | `/admin/san-pham` | Giá: Chủ, Quản trị · Nội dung: + Biên tập |
| Nội dung trang chủ theo từng khối | `/admin/noi-dung` | Chủ, Quản trị, Biên tập |
| Hỏi đáp (chung / theo sản phẩm) | `/admin/noi-dung/faq` | Chủ, Quản trị, Biên tập |
| Trang & chính sách | `/admin/noi-dung/trang` | Chủ, Quản trị, Biên tập |
| SEO theo trang, chuyển hướng 301/302 | `/admin/seo` | SEO: + Biên tập · Chuyển hướng: Chủ, Quản trị |
| Vùng giao hàng (tỉnh × nhóm hàng) | `/admin/van-chuyen` | Sửa: Chủ, Quản trị · Xem: Nhân viên |
| Báo cáo (trạng thái, nguồn, sản phẩm, chiến dịch) | `/admin/bao-cao` | Đầy đủ: Chủ, Quản trị · Cơ bản: Nhân viên |
| Người dùng | `/admin/nguoi-dung` | Chủ, Quản trị |
| Cài đặt (liên hệ, thương hiệu, pháp lý, GTM, mạng xã hội) | `/admin/cai-dat` | Chủ, Quản trị |
| Nhật ký thao tác | `/admin/nhat-ky` | Chủ, Quản trị |

Menu chỉ hiện mục người dùng có quyền; mỗi trang và mỗi thao tác tự kiểm quyền lại ở máy chủ.

## 2. Quy tắc nghiệp vụ được giữ

- **Không chọn thay khách:** Gà biếu sống bắt buộc chọn "Nhận gà sống" hoặc "Làm thịt hộ" — kể cả khi nhân viên nhập tay, form không chọn sẵn.
- **Làm thịt hộ cố định:** phí 0đ, làm sạch, không chế biến/tẩm ướp, hút chân không nguyên con, không chặt — hiển thị trong chi tiết, không có ô sửa.
- **Giá chụp lại:** đơn giá/tên trên yêu cầu là bản chụp lúc tạo; sửa giá sản phẩm không làm đổi yêu cầu cũ.
- **Vùng giao hàng chỉ là gợi ý** cho nhân viên khi xác nhận; không tự chặn hay đổi yêu cầu.
- **Nội dung cần chủ xác nhận (BR-C04):** thông tin bảo quản, khối "Nguồn gốc đã xác minh", trang nguồn gốc/bảo quản/bảo mật, thông tin thương hiệu/liên hệ/pháp lý. Chỉ Chủ kinh doanh đánh dấu xác nhận; người khác sửa → lưu và tự bỏ xác nhận (D-044), phần đó ẩn khỏi trang công khai tới khi chủ duyệt lại.
- **Không có Kê gà Đông Tảo** trong danh mục, seed, nội dung (test `tests/no-ke-ga.test.ts` quét cả mã Admin).

## 3. An toàn

- Mỗi trang gọi `requireAdminPage`, mỗi Server Action đi qua `adminAction` (đăng nhập, quyền, bắt buộc đổi mật khẩu tạm).
- Mọi thao tác ghi đều có nhật ký (ai, lúc nào, trước/sau; không ghi mật khẩu; trang dài chỉ ghi "(đã sửa)").
- Đổi trạng thái kiểm tra "trạng thái mong đợi" → hai người bấm cùng lúc thì người sau nhận thông báo tải lại.
- CSV: UTF-8 có BOM, ô bắt đầu bằng `= + - @` được thêm `'` (chống CSV injection), tối đa 5.000 yêu cầu, ghi nhật ký chỉ gồm bộ lọc và số dòng.
- Tài khoản: Quản trị không sửa được Chủ kinh doanh; không tự khóa/hạ quyền mình; luôn còn ≥ 1 Chủ đang hoạt động; đổi vai trò/khóa/đặt lại mật khẩu → đăng xuất người đó khỏi mọi thiết bị; mật khẩu tạm bắt đổi ở lần đăng nhập đầu.
- Lưu nội dung → `updateTag` làm mới cache trang công khai ngay (sản phẩm, trang chủ, FAQ, trang, SEO, chuyển hướng, cài đặt).

## 4. Kiểm tra đã chạy

- `npm run check`: typecheck, lint, **194 test** (thêm `tests/integration/admin-services.test.ts` – 24 test phân quyền/quy tắc chủ xác nhận/chuyển hướng/người dùng/vận chuyển/báo cáo/tạo thủ công/CSV; `tests/backend/landing-fields.test.ts`).
- `next build` production: thành công, 31 route.
- Trình duyệt (tài khoản Chủ, local): tạo yêu cầu thủ công Gà biếu sống – làm thịt hộ → chi tiết hiện đúng phí 0đ/quy cách; gán nhân viên, xác nhận giao, chuyển Mới → Đang liên hệ → Đã xác nhận → Đang chuẩn bị → Đang làm thịt, đi đủ 5 bước sơ chế; xuất CSV (BOM, cột, dữ liệu đúng); 13 trang Admin mới trả 200.
- Trình duyệt (tài khoản Chủ): lưu khối trang chủ, FAQ, mô tả sản phẩm, giờ làm việc → trang công khai đổi ngay ở lần tải kế tiếp; đã hoàn lại dữ liệu thử. Giao diện mobile 375px: tổng quan, danh sách dạng thẻ, chi tiết, menu thu gọn tự đóng khi chuyển trang, không tràn ngang. Kiểm tra theo vai trò không cần (D-046).

## 5. Kịch bản chủ kinh doanh tự chạy thử (D-046 – vận hành một mình)

Chủ kinh doanh dùng một tài khoản OWNER (đủ mọi quyền). Phân quyền vẫn giữ trong code để sau này thêm người
không phải sửa code; không cần kiểm thử theo vai trò.

1. **Xử lý đơn:** gửi thử một đơn từ trang chủ → vào Yêu cầu, gọi/Zalo khách, xác nhận giao, chuyển tới
   "Đang làm thịt", đi hết các bước sơ chế, rồi "Đang đóng gói" → "Đang giao" → "Hoàn tất". Nhập thử một đơn
   khách đặt qua điện thoại.
2. **Nội dung:** nhập giá + xuất bản sản phẩm; xác nhận thông tin bảo quản; sửa một khối trang chủ và một câu
   FAQ → mở trang công khai xem đã đổi.
3. **Cài đặt:** nhập hotline/Zalo thật và đánh dấu xác nhận → nút Gọi/Zalo hiện trên trang.
4. **Theo dõi:** xem Báo cáo, Nhật ký các thao tác vừa làm; xuất CSV mở bằng Excel.
5. Lặp lại thao tác xử lý đơn trên điện thoại (menu thu gọn, danh sách dạng thẻ).

## 6. Chưa làm / chờ quyết định

| Hạng mục | Lý do |
|---|---|
| Thư viện ảnh, tải ảnh sản phẩm/OG lên S3 | Chờ chốt nơi lưu ảnh (D-021, D-038) |
| Tạo/xóa trang, blog/bài viết | Chưa được duyệt phạm vi (D-041) |
| Logo, GA4, Meta Pixel, Turnstile trong Cài đặt | Chờ quyết định riêng (D-042) |
| Thêm/xóa sản phẩm | Cố định 4 sản phẩm (D-012) |
| Danh sách phường/xã đầy đủ | Dev chỉ có dữ liệu tỉnh mẫu; dữ liệu hành chính thật nhập ở Phase 7 |

Quyết định mới D-038…D-045 trong [decision-log.md](decision-log.md) đang ở trạng thái Proposed.
