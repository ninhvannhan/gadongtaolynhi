# Business Requirements – Landing Page Gà Đông Tảo

> Phase 0 – Discovery · Trạng thái: **DRAFT – chờ chủ kinh doanh review**
> Mọi thông tin đánh dấu `[CẦN XÁC NHẬN]` chưa được cung cấp và **không được tự điền**.

## 1. Bối cảnh

Doanh nghiệp kinh doanh Gà Đông Tảo cần một Landing Page bán hàng cao cấp (Premium Specialty Food) để:

- Giới thiệu sản phẩm và tạo niềm tin.
- Hiển thị giá minh bạch.
- Chuyển đổi khách truy cập thành **yêu cầu đặt hàng (inquiry)** qua 3 kênh: gọi điện, Zalo, form.
- Quản lý yêu cầu đặt hàng trong một Admin Dashboard nhẹ.
- Làm nền tảng SEO và có thể nâng cấp thành E-commerce về sau.

Đây **không** phải website thương mại điện tử: không giỏ hàng, không thanh toán online, không tài khoản khách hàng.

## 2. Mục tiêu kinh doanh

| # | Mục tiêu | Chỉ số đo (đề xuất) |
|---|---|---|
| G1 | Tạo niềm tin, hình ảnh cao cấp | Tỷ lệ thoát, thời gian trên trang, scroll depth |
| G2 | Thu thập yêu cầu đặt hàng | Số `lead_success`, số cuộc gọi/Zalo click |
| G3 | Chuyển yêu cầu thành đơn xác nhận | Tỷ lệ inquiry → CONFIRMED |
| G4 | Tăng traffic tự nhiên | Impressions/Clicks trên Google Search Console |
| G5 | Vận hành gọn nhẹ | Thời gian từ NEW → CONTACTING |

Không có KPI định lượng (con số mục tiêu) nào được cung cấp → `[CẦN XÁC NHẬN]` nếu chủ kinh doanh muốn đặt.

## 3. Khách hàng mục tiêu

| Phân khúc | Nhu cầu chính | Sản phẩm phù hợp | Thông điệp nhấn mạnh |
|---|---|---|---|
| Mua quà biếu | Sang trọng, đóng gói đẹp, giao tận nơi | Gà biếu (sống / làm thịt hộ), Gà ủ muối | Quà biếu đặc sản, đóng gói chỉn chu |
| Mua cho gia đình | Ngon, sạch, giá rõ ràng | Gà ủ muối, Chân gà ủ muối, Chân gà tươi | Giá minh bạch, quy cách rõ |
| Mua gà sống | Chọn gà, nhận gà sống | Gà biếu (sống) – nhận gà sống | Hai hình thức nhận |
| Mua sản phẩm chế biến sẵn | Tiện, dùng ngay | Gà ủ muối, Chân gà ủ muối | Bảo quản, vận chuyển |

Phạm vi thị trường: **toàn quốc**, nhưng khả năng giao **phụ thuộc từng sản phẩm và vùng** (xem BR-SHIP).

## 4. Phạm vi sản phẩm (ĐÃ CHỐT – không thay đổi)

Chỉ đúng **4 sản phẩm**:

| Mã đề xuất | Tên | Loại | Slug | Giá |
|---|---|---|---|---|
| `GA_U_MUOI` | Gà Đông Tảo ủ muối | Đã chế biến | `ga-dong-tao-u-muoi` | Cố định `[CẦN XÁC NHẬN giá + đơn vị]` |
| `GA_BIEU_SONG` | Gà Đông Tảo biếu (sống) | Sống | `ga-dong-tao-bieu-song` | `[CẦN XÁC NHẬN mô hình giá – xem Q-PRICE-02]` |
| `CHAN_GA_U_MUOI` | Chân gà Đông Tảo ủ muối | Đã chế biến | `chan-ga-dong-tao-u-muoi` | Cố định `[CẦN XÁC NHẬN]` |
| `CHAN_GA_TUOI` | Chân gà Đông Tảo tươi | Tươi | `chan-ga-dong-tao-tuoi` | Cố định `[CẦN XÁC NHẬN]` |

**TUYỆT ĐỐI KHÔNG** có "Kê gà Đông Tảo" ở bất kỳ đâu: danh mục, giao diện, seed, SEO, FAQ, bài viết, structured data. (Sẽ có test tự động kiểm tra – xem `implementation-roadmap.md`.)

## 5. Quy tắc nghiệp vụ (Business Rules)

### 5.1 Sản phẩm & giá

- **BR-P01** Giá lấy từ dữ liệu quản trị (database), không hardcode trong component.
- **BR-P02** Sản phẩm chỉ hiển thị khi `is_published = true` **và** đã có giá hợp lệ (> 0). Seed ban đầu để `is_published = false` cho tới khi chủ kinh doanh nhập giá.
- **BR-P03** Khi khách gửi yêu cầu, lưu **snapshot** tên và đơn giá sản phẩm tại thời điểm gửi.
- **BR-P04** Giá hiển thị là **giá tham khảo để nhân viên xác nhận**; hệ thống không tự tính tổng tiền phải trả, không thu tiền.
- **BR-P05** Chỉ có 4 sản phẩm; Admin **không** được tạo sản phẩm mới trong MVP (chỉ sửa 4 sản phẩm đã có). Lý do: tránh mở rộng phạm vi ngoài nghiệp vụ đã chốt. `[CẦN XÁC NHẬN – xem D-012]`

### 5.2 Dịch vụ làm thịt hộ (chỉ cho Gà Đông Tảo biếu sống)

- **BR-B01** Hai hình thức nhận: `LIVE` (nhận gà sống) và `BUTCHER` (làm thịt hộ miễn phí).
- **BR-B02** Hình thức nhận **chỉ áp dụng** cho sản phẩm Gà Đông Tảo biếu (sống); sản phẩm khác không có trường này.
- **BR-B03** Phí làm thịt hộ = **0 VNĐ**, luôn luôn. Không cộng phí. Ràng buộc ở cả backend và database (CHECK constraint).
- **BR-B04** Quy cách làm thịt hộ cố định: làm thịt, làm sạch, **không** tẩm ướp, **không** nấu chín, **không** chế biến, hút chân không, đóng gói **nguyên con**, **không** chặt nhỏ, bảo quản lạnh phù hợp trước khi giao.
- **BR-B05** Khi `service_type = BUTCHER`: `processing_type = CLEANED_RAW`, `packaging_type = VACUUM_SEALED_WHOLE`, `service_fee = 0` – do backend gán, không nhận từ client.
- **BR-B06** Hệ thống **không** tự động thay đổi lựa chọn của khách. Mọi thay đổi do nhân viên thực hiện sau khi khách đồng ý, có ghi audit log.
- **BR-B07** Không có bước "chế biến", "tẩm ướp", "chặt nhỏ" trong quy trình sơ chế. Hình ảnh minh họa dịch vụ không được thể hiện gà đã nấu chín.

### 5.3 Yêu cầu đặt hàng (Inquiry)

- **BR-I01** Khách không cần tài khoản.
- **BR-I02** Mỗi yêu cầu có **mã yêu cầu** duy nhất, hiển thị cho khách ở trang cảm ơn.
- **BR-I03** Hệ thống **không tự xác nhận đơn**, không tự tính/thu tiền. Nhân viên liên hệ để xác nhận.
- **BR-I04** Trạng thái: `NEW → CONTACTING → CONFIRMED → PREPARING → (PROCESSING) → PACKING → SHIPPING → COMPLETED`, `CANCELLED` từ bất kỳ trạng thái chưa kết thúc. `PROCESSING` chỉ áp dụng khi có dòng `BUTCHER`.
- **BR-I05** Mọi thay đổi trạng thái lưu lịch sử (ai, khi nào, từ → đến, ghi chú).
- **BR-I06** Lưu nguồn khách (source/UTM/referrer) để báo cáo.
- **BR-I07** Một yêu cầu MVP: khách chọn **1 sản phẩm / 1 lần gửi** trên form (đơn giản cho mobile). Database vẫn hỗ trợ nhiều dòng (`inquiry_items`) để nâng cấp sau. `[CẦN XÁC NHẬN – xem Q-FORM-01]`

### 5.4 Vận chuyển (BR-SHIP)

- **BR-S01** Phân biệt 4 nhóm vận chuyển: Gà sống, Gà đã sơ chế (làm thịt hộ), Gà ủ muối, Chân gà tươi. (Chân gà ủ muối dùng chung nhóm "ủ muối" – `[CẦN XÁC NHẬN]`.)
- **BR-S02** Không mặc định mọi địa chỉ giao được mọi sản phẩm. Admin cấu hình vùng giao + điều kiện theo nhóm vận chuyển.
- **BR-S03** Form **không chặn** khách ở vùng chưa cấu hình; chỉ hiển thị thông báo "Nhân viên sẽ xác nhận khả năng giao hàng". Nhân viên xác nhận trước khi chuyển `CONFIRMED`.
- **BR-S04** Không tự tạo thông tin đơn vị vận chuyển, phí vận chuyển, cam kết giao lạnh, nhiệt độ, thời hạn bảo quản.

### 5.5 Nội dung & pháp lý

- **BR-C01** Không tự tạo: tên thương hiệu, hotline, địa chỉ, giấy phép, chứng nhận, nguồn gốc, cam kết, đánh giá/review.
- **BR-C02** Thông tin chưa có → cấu hình trong Admin; phần giao diện tương ứng **tự ẩn** khi trống (không hiển thị placeholder giả ra production).
- **BR-C03** Ảnh chưa có → placeholder đẹp, có nhãn "Ảnh minh họa – sẽ thay ảnh thật" (chỉ trong môi trường dev/staging hoặc khi Admin chưa upload). Không dùng ảnh AI giả làm ảnh sản phẩm thật.
- **BR-C04** Thông tin nhiệt độ, thời hạn bảo quản phải do chủ kinh doanh xác nhận trước khi xuất bản.

## 6. Ngoài phạm vi MVP

- Giỏ hàng, checkout, thanh toán online, ví, cổng thanh toán.
- Tài khoản khách hàng, đăng nhập khách hàng.
- Tính phí vận chuyển tự động, tích hợp API hãng vận chuyển.
- Quản lý kho/tồn kho.
- Chương trình khuyến mãi, mã giảm giá, tích điểm.
- Đa ngôn ngữ, đa tiền tệ.
- Ứng dụng di động.
- Chat realtime trên website (dùng Zalo thay thế).
- Blog/tin tức: **chuẩn bị cấu trúc**, triển khai giao diện khi được phê duyệt (Phase 3).

## 7. Ràng buộc

- Ngôn ngữ: tiếng Việt. Tiền tệ: VNĐ.
- Giai đoạn đầu chạy local; chưa DNS, chưa production.
- Tên miền: chưa có (quản lý tại Mắt Bão – chủ kinh doanh tự thao tác).
- Chủ kinh doanh kiểm soát toàn bộ tài khoản và hạ tầng; đội phát triển không đăng nhập tài khoản ngoài, không mua dịch vụ, không đổi DNS.
- Thay đổi ảnh hưởng dữ liệu hoặc chi phí phải được chủ kinh doanh xác nhận.

## 8. Giả định (cần xác nhận)

| # | Giả định | Ảnh hưởng nếu sai |
|---|---|---|
| A1 | Thanh toán diễn ra ngoài hệ thống (chuyển khoản/COD do nhân viên thỏa thuận) | Nội dung FAQ "thanh toán" |
| A2 | Địa giới hành chính dùng mô hình 2 cấp Tỉnh/Thành – Phường/Xã (sau sắp xếp 2025) | Dữ liệu form địa chỉ |
| A3 | Số nhân viên Admin ít (1–5 người) | Thiết kế RBAC, rate limit in-process |
| A4 | Lưu lượng truy cập giai đoạn đầu thấp–trung bình | Chọn 1 VPS, không cần Redis/queue |
| A5 | Mỗi lần gửi form chọn 1 sản phẩm | UX form |

## 9. Câu hỏi mở

Danh sách đầy đủ ở `README.md` → mục "Thông tin cần xác nhận".
