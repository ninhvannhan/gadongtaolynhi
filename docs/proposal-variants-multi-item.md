# Đề xuất: nhiều loại giá mỗi sản phẩm & chọn nhiều sản phẩm một lần

> Trạng thái: **Đã làm xong 4 lát (2026-12-06).** ✅ Đã làm (2026-12-05, theo yêu cầu chủ): chọn nhiều sản phẩm một lần, mỗi sản phẩm một số lượng, gà biếu chia nhận sống/làm thịt hộ, tóm tắt + tạm tính, Admin hiện đủ các dòng. Giới hạn số lượng sản phẩm tính theo tổng các dòng của sản phẩm đó.
> Tạo đơn thủ công trong Admin cũng đã nhận nhiều dòng.
> Nhiều loại/giá: mockup `design/bang-gia-dat-hang.html` đã duyệt (2026-12-06). ✅ Lát ① dữ liệu loại + Admin quản lý loại. ✅ Lát ② thẻ sản phẩm (2 cột, ảnh trái từ màn rộng) + trang chi tiết hiện "Từ …" và bảng loại – quy cách – giá. ✅ Lát ③ form khách chọn ± theo từng loại, API bắt buộc loại đang bán và chụp tên + giá loại từng dòng, tạo đơn thủ công theo loại, chi tiết/danh sách đơn hiện tên loại. ✅ Lát ④ CSV có cột Loại + Thành tiền (tạm tính); báo cáo "Theo sản phẩm & loại" (nhóm theo tên loại chụp lúc gửi – đổi tên loại thì đơn cũ vẫn giữ tên cũ).
> ✅ Giống mockup (2026-12-06): bảng giá trang chủ kiêm bảng chọn + tóm tắt dính bên phải (màn rộng) / thanh tóm tắt dưới màn hình (mobile); form đặt hàng hiện tóm tắt; trang sản phẩm dùng cùng bảng chọn; lựa chọn giữ khi chuyển trang (sessionStorage, không dữ liệu cá nhân). `ProductCard` không còn dùng ở trang chủ (giữ file). Gà biếu (chủ yêu cầu 2026-12-06): mỗi loại 1 ô số lượng + ô tích "Làm thịt hộ miễn phí"; không tích = nhận gà sống.
> Mockup tương tác: `design/order-multi.html` (chạy `node design/serve.mjs` → http://localhost:4173/order-multi.html).
> Tên loại, quy cách, giá trong mockup là số liệu minh họa.

## 1. Yêu cầu mới

1. Mỗi sản phẩm (vẫn đúng 4 sản phẩm) có **nhiều loại**, mỗi loại một mức giá.
2. Khách chọn **nhiều sản phẩm/loại trong một lần gửi**, mỗi loại một số lượng khác nhau.

## 2. Hiện trạng – chỗ chưa đáp ứng

| Chỗ | Hiện tại | Vấn đề với yêu cầu mới |
|---|---|---|
| Dữ liệu sản phẩm | Mỗi sản phẩm 1 giá (`products.price`, `price_unit`) | Không lưu được nhiều loại/giá |
| Thẻ sản phẩm (trang chủ) | Hiện 1 giá | Khách không biết có nhiều loại; giá hiển thị sai nếu có nhiều mức |
| Trang sản phẩm | 1 giá + nút "Đặt hàng" | Không chọn được loại |
| Form đặt hàng | Chọn **1** sản phẩm (radio), 1 ô số lượng (D-008, `MAX_ITEMS_PER_INQUIRY = 1`) | Không chọn được nhiều; không chọn loại |
| Kiểm tra dữ liệu | Chặn trùng theo sản phẩm | Cần cho cùng sản phẩm nhiều dòng (khác loại / khác hình thức nhận) |
| Yêu cầu trong DB | Đã hỗ trợ nhiều dòng `inquiry_items`, chụp giá từng dòng | ✅ Dùng tiếp, chỉ cần thêm thông tin loại |
| Sơ chế làm thịt hộ | Theo từng dòng | ✅ Dùng tiếp |
| Admin | Sửa 1 giá/sản phẩm; tạo đơn thủ công 1 dòng | Cần quản lý loại; đơn thủ công nhiều dòng |

Kết luận: phần lõi xử lý yêu cầu (nhiều dòng, giá chụp lại, sơ chế từng dòng, trạng thái) **giữ nguyên**. Phần cần làm lại là
dữ liệu sản phẩm (thêm "loại") và toàn bộ giao diện chọn sản phẩm phía khách.

## 3. Thiết kế UX/UI đề xuất

### Nguyên tắc
- **Không thành giỏ hàng/thanh toán** (giữ phạm vi D-000): vẫn là "gửi yêu cầu, nhân viên gọi lại xác nhận". Không có tài khoản, không thanh toán.
- **Chọn ngay tại chỗ, ít bước:** mỗi loại có nút − / + bắt đầu từ 0; không cần "thêm vào giỏ" rồi mở giỏ.
- **Luôn thấy mình đã chọn gì:** khung "Sản phẩm đã chọn" (desktop: cột phải cố định; mobile: thanh dưới màn hình "4 loại · 5 sản phẩm · Tạm tính …").
- **Không chọn thay khách (gà biếu sống):** mỗi loại có **2 ô số lượng riêng** "Nhận gà sống" và "Làm thịt hộ", đều bắt đầu từ 0 – khách tự nhập; có thể chia vài con sống, vài con làm thịt. Quy cách làm thịt hộ (0đ, làm sạch, không tẩm ướp, hút chân không nguyên con, không chặt) hiện ngay cạnh.
- Mobile trước: nút ±44px, nhóm sản phẩm mở/đóng được, thanh tóm tắt luôn thấy.

### Màn hình
| # | Màn | Thay đổi |
|---|---|---|
| 1 | Thẻ sản phẩm (trang chủ) | "Từ 650.000đ / con" + nhãn các loại ("Loại A", "Loại B · tạm hết"); nút "Chọn loại & số lượng" → mở đúng nhóm trong form |
| 2 | Form – Bước 1 "Chọn sản phẩm" | 4 nhóm sản phẩm (mở/đóng); mỗi loại: tên, quy cách, giá, nút ±. Bên cạnh/bên dưới: danh sách đã chọn, nút "Bỏ", **Tạm tính** (chưa gồm ship) |
| 3 | Trang sản phẩm | Dùng lại đúng bảng chọn của sản phẩm đó; số lượng đã chọn được giữ khi sang form/sản phẩm khác (lưu trong trình duyệt) |
| – | Form – Bước 2 thông tin nhận hàng | Giữ nguyên (tên, SĐT, tỉnh/phường, địa chỉ, ghi chú, đồng ý liên hệ) |
| – | Trang cảm ơn | Liệt kê các dòng đã gửi + tạm tính |

### Trường hợp đặc biệt
- Loại **tạm hết**: hiện mờ, không bấm được (chủ bật/tắt trong Admin).
- Giá đổi giữa lúc khách chọn và lúc gửi: máy chủ lấy giá mới nhất để chụp lại; nếu loại vừa bị ẩn → báo "Loại X vừa ngừng bán, vui lòng chọn lại" và giữ các dòng khác.
- Chưa chọn gì mà bấm gửi → báo lỗi ở bước 1, cuộn tới danh sách.
- Giới hạn chống nhập nhầm: mỗi dòng tối đa theo cấu hình loại (mặc định 50), tối đa 20 dòng/yêu cầu.
- Tracking: sự kiện chọn/gửi chỉ gửi mã loại, số lượng, giá trị tạm tính – không có tên/SĐT/địa chỉ.

## 4. Ảnh hưởng tới hệ thống (khi được duyệt)

| Lớp | Việc |
|---|---|
| CSDL | Bảng mới `product_variants` (sản phẩm, tên loại, quy cách, giá, đơn vị, SL tối thiểu/tối đa, thứ tự, đang bán/tạm hết). `inquiry_items` thêm `variant_id` + `variant_name_snapshot`; mỗi yêu cầu không trùng (loại, hình thức nhận). Chuyển giá hiện có của 4 sản phẩm thành 1 loại mặc định để không mất dữ liệu |
| Quy tắc | Sản phẩm hiển thị khi có ≥ 1 loại đang bán và có giá (thay cho BR-P02 hiện tại). Bỏ D-008 (1 sản phẩm/lần) |
| API & form | Nhận nhiều dòng; kiểm tra từng dòng; chụp giá + tên loại từng dòng |
| Giao diện khách | Thẻ sản phẩm, trang sản phẩm, form bước 1, trang cảm ơn (theo mockup) |
| Admin | Trang sản phẩm thêm mục "Các loại & giá" (thêm/sửa/sắp xếp/tạm hết/ẩn – không xóa loại đã có đơn); chi tiết yêu cầu hiện loại từng dòng; tạo đơn thủ công nhiều dòng; CSV/báo cáo theo loại |
| Thông báo | Nội dung: mã yêu cầu + số dòng + tạm tính (không thông tin cá nhân) |
| Test | Cập nhật test schema/API/admin; thêm test nhiều dòng, gà biếu chia sống/làm thịt, loại tạm hết, giá đổi |

Ước lượng: mở lại một phần Phase 2 (schema), 3 (giao diện), 4 (API), 5 (Admin). Làm theo lát dọc:
① dữ liệu loại + Admin quản lý loại → ② trang sản phẩm/thẻ → ③ form nhiều dòng + API → ④ Admin đơn/CSV/báo cáo. Mỗi lát có demo.

## 5. Phương án đã cân nhắc

| Phương án | Ưu | Nhược | Đề xuất |
|---|---|---|---|
| A. Bảng chọn với nút ± (mockup) | Ít bước, thấy hết loại, hợp mobile, không thành "giỏ hàng" | Danh sách dài nếu nhiều loại → đã xử lý bằng nhóm mở/đóng | ✅ |
| B. Giỏ hàng (thêm vào giỏ → mở giỏ) | Quen thuộc với khách mua online | Thêm bước, dễ bị hiểu là thương mại điện tử/thanh toán | ✗ |
| C. Giữ 1 sản phẩm/lần, khách ghi thêm vào ghi chú | Không phải sửa | Không đáp ứng yêu cầu, nhân viên phải đọc ghi chú | ✗ |

## 6. Câu hỏi cần chủ kinh doanh chốt (trước khi code)

1. **Danh sách loại** của từng sản phẩm: tên loại, quy cách (vd khối lượng, trống/mái…), giá, đơn vị tính. Tôi không tự đặt.
2. **Cách tính giá**: giá cố định theo loại (theo con/hộp), hay theo **kg cân thực tế**? Nếu theo kg, tổng chỉ là ước tính và cần ghi rõ.
3. Có hiển thị **"Tạm tính" (tổng tiền dự kiến)** cho khách không? Đề xuất: có, kèm dòng "chưa gồm ship, nhân viên xác nhận lại".
4. Gà biếu sống: cho phép **cùng một loại chia vài con sống, vài con làm thịt hộ** trong một yêu cầu? (mockup đang cho phép)
5. Cần trạng thái **"tạm hết"** theo loại và **giới hạn số lượng** mỗi loại không? Nếu có, mức nào?
6. Giá có **thay đổi theo số lượng** (mua nhiều giảm giá) không? Đề xuất: chưa làm ở bản này.

### Câu trả lời của chủ kinh doanh (2026-12-05)

| # | Câu hỏi | Trả lời |
|---|---|---|
| 1 | Danh sách loại | ✅ **Bảng giá chủ gửi 2026-12-06** (xem bảng "Danh sách loại" bên dưới) |
| 2 | Cách tính giá | ✅ **Giá cố định theo loại** (theo con/hộp/…); tạm tính là số chính xác, không phải ước tính theo kg |
| 3 | Hiện "Tạm tính" | ✅ **Có**, kèm dòng "chưa gồm phí vận chuyển, nhân viên sẽ gọi xác nhận lại" |
| 4 | Gà biếu chia sống/làm thịt hộ | ✅ **Cho phép**: mỗi loại 2 ô số lượng riêng, đều bắt đầu từ 0 |
| 5 | "Tạm hết" & giới hạn số lượng | ✅ **Chưa cần** ở bản này: không có trạng thái tạm hết, không giới hạn theo loại (vẫn giữ giới hạn kỹ thuật chống nhập nhầm: tối đa 999/dòng như hiện tại, 20 dòng/yêu cầu). Muốn tạm ngừng một loại thì ẩn loại đó trong Admin |
| 6 | Giá theo số lượng | ✅ **Chưa làm** ở bản này (chủ xác nhận 2026-12-05) |

Ảnh hưởng tới thiết kế: bỏ nhãn "tạm hết" và trường SL tối thiểu/tối đa khỏi bảng `product_variants`; giữ cờ "đang bán/ẩn".

### Danh sách loại (bảng giá chủ gửi 2026-12-06)

| Sản phẩm (mã) | Loại | Quy cách | Giá | Đơn vị |
|---|---|---|---|---|
| Gà Đông Tảo ủ muối (GA_U_MUOI) | Loại thường | Chân to, nặng 3 kg | 1.500.000đ | con |
| | Loại VIP | Chân siêu khủng, nặng trên 3,5 kg | 2.500.000đ | con |
| Gà Đông Tảo biếu (GA_BIEU_SONG) – trên bảng giá là "Gà Tươi Thịt Sạch" | Loại VIP | Chân siêu khủng, nặng trên 3,7 kg | 2.500.000đ | con |
| | Loại 1 | Chân khủng, nặng trên 3,3 kg | 2.000.000đ | con |
| | Loại 2 | Chân to, nặng trên 3 kg | 1.500.000đ | con |
| Chân gà Đông Tảo ủ muối (CHAN_GA_U_MUOI) | Size 4 cái/kg | – | 1.000.000đ | kg |
| | Size 2 cái/kg | – | 1.300.000đ | kg |
| Chân gà Đông Tảo tươi (CHAN_GA_TUOI) | Size 4 cái/kg | – | 1.000.000đ | kg |
| | Size 2 cái/kg | – | 1.300.000đ | kg |

Chủ xác nhận (2026-12-06):
- "Gà Tươi Thịt Sạch" là các loại của Gà biếu, vẫn chọn nhận sống hoặc làm thịt hộ (0đ).
- 2 size chân gà áp dụng cho cả chân gà ủ muối và chân gà tươi, cùng giá.
- Chân gà đặt theo **kg chẵn**.
- Giữ tông đỏ đô – vàng.

**Kê gà Đông Tảo** có trên bảng giá nhưng **không đưa lên web** (quy định cấm).

Mockup bằng dữ liệu thật: `design/bang-gia-dat-hang.html` (bảng giá gộp với chọn hàng, form nhận hàng, trang sản phẩm).

Khi có câu trả lời, tôi cập nhật mockup bằng dữ liệu thật để duyệt giao diện, ghi quyết định D-047 (thay D-008) rồi mới bắt đầu lát ①.
