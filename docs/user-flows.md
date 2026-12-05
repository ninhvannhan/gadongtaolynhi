# User Flows

> Phase 0 – DRAFT. Sơ đồ dạng Mermaid (xem được trên GitHub/VS Code).

## 1. Luồng chuyển đổi khách truy cập

```mermaid
flowchart TD
  A[Khách vào từ Google / Facebook Ads / Zalo / Direct] --> B[Landing Page hoặc Trang sản phẩm]
  B --> C{Hành động}
  C -->|Bấm Gọi| D[tel: hotline - event click_phone]
  C -->|Bấm Zalo| E[Mở link Zalo - event click_zalo]
  C -->|Bấm Đặt hàng| F[Cuộn tới form, chọn sẵn sản phẩm - event click_order]
  C -->|Xem sản phẩm| G[Trang sản phẩm - event view_item] --> C
  F --> H[Điền form - event form_start ở lần tương tác đầu]
  H --> I[Bấm Gửi]
  I --> J{Server validate + chống spam}
  J -->|Lỗi| K[Hiển thị lỗi theo trường, giữ dữ liệu] --> H
  J -->|Bị rate limit| L[Thông báo thử lại sau + gợi ý Gọi/Zalo]
  J -->|OK| M[Lưu DB trong transaction, sinh mã yêu cầu]
  M --> N[event form_submit + lead_success - Trang cảm ơn: mã yêu cầu + Gọi/Zalo]
  M -.async.-> O[Thông báo Admin: Email/Telegram]
  D --> P[Nhân viên nhận cuộc gọi, tạo inquiry thủ công, source=PHONE]
  E --> Q[Nhân viên chat Zalo, tạo inquiry thủ công, source=ZALO_CHAT]
```

> `form_submit` chỉ bắn **sau khi** backend trả về thành công (đúng yêu cầu XII). Xem `conversion-tracking.md`.
> **Đề xuất:** Admin có nút "Tạo yêu cầu thủ công" để đơn qua điện thoại/Zalo cũng vào cùng hệ thống báo cáo (D-011, cần duyệt).

## 2. Luồng form – Gà Đông Tảo biếu (sống)

```mermaid
flowchart TD
  A[Chọn sản phẩm: Gà Đông Tảo biếu sống] --> B[Hiện nhóm Hình thức nhận - KHÔNG chọn sẵn]
  B --> C{Khách chọn}
  C -->|Nhận gà sống| D[service_type = LIVE]
  C -->|Làm thịt hộ miễn phí| E[Hiện: Làm sạch, không chế biến, hút chân không nguyên con, không chặt nhỏ. Phí dịch vụ: 0đ]
  E --> F[service_type = BUTCHER]
  C -->|Không chọn| X[Lỗi: Vui lòng chọn hình thức nhận]
  D --> G[Gửi form]
  F --> G
  G --> H[Backend gán: service_fee=0; nếu BUTCHER thì processing_type=CLEANED_RAW, packaging_type=VACUUM_SEALED_WHOLE]
```

Đổi sang sản phẩm khác → nhóm "Hình thức nhận" ẩn và giá trị bị loại khỏi payload; backend từ chối nếu sản phẩm không phải gà sống mà vẫn có `service_type`.

## 3. Luồng xử lý yêu cầu (Admin)

```mermaid
stateDiagram-v2
  [*] --> NEW
  NEW --> CONTACTING: Nhân viên nhận và gọi
  CONTACTING --> CONFIRMED: Khách xác nhận + đã kiểm tra khả năng giao
  CONFIRMED --> PREPARING
  PREPARING --> PROCESSING: chỉ khi có dòng BUTCHER
  PREPARING --> PACKING: không có dòng BUTCHER
  PROCESSING --> PACKING: mọi dòng BUTCHER đã VACUUM_SEALED
  PACKING --> SHIPPING
  SHIPPING --> COMPLETED
  NEW --> CANCELLED
  CONTACTING --> CANCELLED
  CONFIRMED --> CANCELLED
  PREPARING --> CANCELLED
  PROCESSING --> CANCELLED
  PACKING --> CANCELLED
  SHIPPING --> CANCELLED
  COMPLETED --> [*]
  CANCELLED --> [*]
```

Quy tắc:

- Chỉ chuyển theo mũi tên trên; backend kiểm tra bằng state machine thuần (`modules/inquiry/domain/state-machine.ts`), có unit test.
- `CANCELLED` bắt buộc lý do. `COMPLETED`/`CANCELLED` là trạng thái kết thúc (mở lại: `[CẦN XÁC NHẬN]`, đề xuất chỉ OWNER, có audit).
- `CONFIRMED` yêu cầu cờ "Đã xác nhận khả năng giao".
- Không cho lùi trạng thái trong MVP (tránh sai báo cáo) – `[CẦN XÁC NHẬN]`.
- Mọi chuyển trạng thái ghi `inquiry_status_histories` + `audit_logs`.

## 4. Luồng sơ chế (dòng BUTCHER)

```mermaid
stateDiagram-v2
  [*] --> WAITING: Chờ sơ chế
  WAITING --> BUTCHERING: Đang làm thịt
  BUTCHERING --> CLEANED: Đã làm sạch
  CLEANED --> WAITING_VACUUM: Chờ hút chân không
  WAITING_VACUUM --> VACUUM_SEALED: Đã hút chân không
  VACUUM_SEALED --> [*]
```

Không có bước chế biến, tẩm ướp, chặt nhỏ. Không có trường phí.

## 5. Luồng cập nhật nội dung

```mermaid
flowchart LR
  A[Editor/Admin sửa sản phẩm, giá, FAQ] --> B[Server Action: kiểm tra quyền + Zod]
  B --> C[Lưu DB + audit_logs]
  C --> D[revalidateTag - trang public cập nhật]
```

## 6. Luồng đăng nhập Admin

```mermaid
flowchart TD
  A[Trang đăng nhập] --> B[Email + mật khẩu]
  B --> C{Rate limit / đang khóa?}
  C -->|Bị khóa| D[Thông báo thử lại sau]
  C -->|OK| E{argon2id verify}
  E -->|Sai| F[Tăng đếm lỗi, thông báo chung chung] --> A
  E -->|Đúng| G[Tạo session DB, cookie httpOnly Secure SameSite=Lax] --> H[Dashboard]
```

## 7. Luồng khách quay lại (không tài khoản)

Khách không tra cứu được trạng thái online trong MVP. Trang cảm ơn hướng dẫn: giữ mã yêu cầu, liên hệ hotline/Zalo kèm mã để hỏi tình trạng.
