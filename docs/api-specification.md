# API Specification

> Phase 0 – DRAFT. Public API dùng **Route Handlers** (JSON). Admin dùng **Server Actions** (gọi trực tiếp từ form Admin) – được mô tả dưới dạng hợp đồng hàm để dễ review/test; một số thao tác cần HTTP (upload, export) dùng Route Handler `/api/admin/*`.

## 1. Quy ước chung

- JSON UTF-8. Thời gian ISO 8601 UTC. Tiền: số nguyên VNĐ.
- Lỗi thống nhất:
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ", "fields": { "phone": "Số điện thoại không hợp lệ" } } }
```
| HTTP | code |
|---|---|
| 400 | `VALIDATION_ERROR`, `BAD_REQUEST` |
| 401 | `UNAUTHENTICATED` |
| 403 | `FORBIDDEN` |
| 404 | `NOT_FOUND` |
| 409 | `INVALID_TRANSITION`, `CONFLICT` |
| 413 | `PAYLOAD_TOO_LARGE` |
| 422 | `SPAM_DETECTED` (trả thông điệp chung, không tiết lộ lý do) |
| 429 | `RATE_LIMITED` (+ header `Retry-After`) |
| 500 | `INTERNAL_ERROR` (kèm `requestId`) |

## 2. Public

### POST `/api/inquiries`

Tạo yêu cầu đặt hàng.

Request:
```json
{
  "customerName": "Nguyễn Văn A",
  "phone": "0912345678",
  "items": [
    { "productCode": "GA_BIEU_SONG", "quantity": 2, "serviceType": "BUTCHER" }
  ],
  "provinceCode": "01",
  "wardCode": "00004",
  "address": "Số 1 ngõ 2 ...",
  "note": "Giao giờ hành chính",
  "consent": true,
  "tracking": {
    "utmSource": "facebook", "utmMedium": "cpc", "utmCampaign": "tet2027",
    "utmTerm": null, "utmContent": null,
    "referrer": "https://...", "landingPath": "/san-pham/ga-dong-tao-bieu-song",
    "gclid": null, "fbclid": "..."
  },
  "antiSpam": { "hp": "", "startedAt": 1764921600000, "turnstileToken": null },
  "idempotencyKey": "uuid-v4"
}
```

Validation (Zod, dùng chung client/server):
| Trường | Quy tắc |
|---|---|
| customerName | 2–80 ký tự, chữ cái tiếng Việt/khoảng trắng/.-' |
| phone | SĐT VN: chuẩn hóa `+84`/`84` → `0`, regex `^0(3|5|7|8|9)\d{8}$` (cập nhật nếu đầu số thay đổi) |
| items | MVP: đúng 1 phần tử (server cho phép tối đa 4 để sẵn nâng cấp – cờ cấu hình) |
| productCode | thuộc enum, sản phẩm phải `is_published` |
| quantity | số nguyên trong `[min_quantity, max_quantity]` của sản phẩm |
| serviceType | **bắt buộc** nếu GA_BIEU_SONG, **cấm** nếu sản phẩm khác |
| provinceCode | tồn tại & active |
| wardCode | thuộc provinceCode (bắt buộc hay không: theo cấu hình) |
| address | 5–255 ký tự |
| note | ≤ 1000 ký tự |
| consent | phải `true` |
| antiSpam.hp | phải rỗng |
| antiSpam.startedAt | now − startedAt ≥ 3s và ≤ 24h |

Server **bỏ qua/không nhận** từ client: giá, tên sản phẩm, service_fee, processing_type, packaging_type, status, source (source được suy ra từ tracking).

Response `201`:
```json
{ "inquiryCode": "GDT-261205-7KQ3", "redirectTo": "/cam-on?ma=GDT-261205-7KQ3" }
```
Idempotency: cùng `idempotencyKey` trong 10 phút → trả lại kết quả cũ (200).

Rate limit (mặc định, cấu hình được): 5 yêu cầu / 10 phút / IP; 3 yêu cầu / 1 giờ / SĐT.

### GET `/api/locations/provinces`
`200 [{ "code": "01", "name": "Thành phố Hà Nội" }]` – cache dài (revalidate khi Admin cập nhật).

### GET `/api/locations/provinces/{code}/districts`
`200 [{ "code": "326", "name": "Huyện Văn Giang" }]` – mã tỉnh 2 chữ số; sai định dạng → 400 (D-050).

### GET `/api/locations/districts/{code}/wards`
`200 [{ "code": "12040", "name": "Xã Liên Nghĩa" }]` – mã quận/huyện 3 chữ số; sai định dạng → 400 (D-050).

### GET `/api/locations/provinces/{code}/wards`
`200 [{ "code": "...", "name": "Phường ..." }]` – giữ để tương thích; form dùng endpoint theo quận/huyện.

### GET `/api/health`
`200 { "status": "ok", "db": "ok" }` – không lộ phiên bản/secret.

### Trang `/cam-on?ma=...`
Chỉ hiển thị mã và hướng dẫn chung; **không** hiển thị tên/SĐT/địa chỉ (tránh lộ dữ liệu nếu ai đó đoán mã).

## 3. Admin – Auth

| Hàm / Endpoint | Quyền | Mô tả |
|---|---|---|
| `login({email, password})` | public | Rate limit 5 lần/15 phút/IP+email; khóa 15 phút sau 10 lần sai |
| `logout()` | đã đăng nhập | Xóa session |
| `logoutAllSessions()` | đã đăng nhập | |
| `changePassword({current, next})` | đã đăng nhập | Mật khẩu ≥ 12 ký tự, kiểm tra không trùng email |

## 4. Admin – Inquiry

| Hàm | Quyền | Mô tả |
|---|---|---|
| `listInquiries({status?, productCode?, serviceType?, source?, assignedUserId?, from?, to?, q?, page, pageSize})` | STAFF+ | Phân trang ≤ 50 |
| `getInquiry(code)` | STAFF+ | Kèm items, histories, notes, processing, gợi ý shipping_rules |
| `changeInquiryStatus({code, toStatus, note?})` | STAFF+ | Kiểm tra state machine; 409 `INVALID_TRANSITION` |
| `assignInquiry({code, userId})` | ADMIN+ (STAFF tự nhận việc chưa gán) | |
| `markDeliveryChecked({code, note})` | STAFF+ | Điều kiện CONFIRMED |
| `updateProcessingStage({itemId, toStage})` | STAFF+ | Chỉ tiến 1 bước theo thứ tự |
| `addInquiryNote({code, body})` | STAFF+ | |
| `updateInquiryDetails({code, quantity?, address?, serviceType?, ...})` | STAFF+ | Chỉ trước PREPARING; ghi audit; không đổi `unit_price_snapshot` |
| `createManualInquiry({...same as public, source: PHONE|ZALO_CHAT})` | STAFF+ | Đề xuất D-011 |
| `GET /api/admin/inquiries/export.csv?...` | ADMIN+ | Ghi audit khi export |

## 5. Admin – Nội dung

| Hàm | Quyền |
|---|---|
| `updateProduct({id, name, price, priceUnit, priceNote, shortDescription, description, specification, storageInfo, storageInfoConfirmed, shippingInfo, minQuantity, maxQuantity, isPublished, sortOrder})` | ADMIN+ (giá) / EDITOR (mô tả, không sửa giá) |
| `setProductImages({productId, mediaIds[], primaryId})` | EDITOR+ |
| `updateLandingSection({key, title, content, isVisible, sortOrder})` | EDITOR+ |
| `upsertFaq / deleteFaq / reorderFaqs` | EDITOR+ |
| `upsertPage / publishPage` | EDITOR+ (trang cần xác nhận chủ → OWNER publish) |
| `upsertArticle / publishArticle` | EDITOR+ |
| `updateSeoMetadata({path, ...})` | EDITOR+ |
| `upsertRedirect / deleteRedirect` | ADMIN+ |
| `updateSiteSettings({key, value})` | ADMIN+ (khóa pháp lý/liên hệ: OWNER xác nhận) |
| `POST /api/admin/media/presign` → upload trực tiếp S3 → `confirmMediaUpload({key, alt, category, isRealPhoto})` | EDITOR+ – kiểm tra MIME, ≤ 10MB, sharp tạo biến thể |
| `upsertShippingRule({provinceCode, shippingCategory, support, note})` | ADMIN+ |

## 6. Admin – Người dùng & báo cáo

| Hàm | Quyền |
|---|---|
| `listUsers / createUser / updateUserRole / deactivateUser / resetUserPassword` | OWNER, ADMIN (ADMIN không sửa OWNER) |
| `getReportSummary({from, to})` → `{ total, new, confirmed, completed, cancelled, conversionRate, bySource[], byProduct[], byServiceType[] }` | ADMIN+ (STAFF xem bản rút gọn – `[CẦN XÁC NHẬN]`) |
| `listAuditLogs({...})` | OWNER, ADMIN |

`conversionRate = count(ever_confirmed_at IS NOT NULL) / count(*)` trên inquiry tạo trong kỳ.

## 7. Suy ra `source`

| Điều kiện (ưu tiên từ trên xuống) | source |
|---|---|
| `gclid` hoặc utm_medium ∈ {cpc, ppc, paid} & utm_source=google | GOOGLE_ADS |
| `fbclid` + utm_medium paid, hoặc utm_source ∈ {facebook, fb, meta} & paid | FACEBOOK_ADS |
| utm_source ∈ {zalo} hoặc referrer chứa zalo | ZALO |
| utm_source facebook không paid / referrer facebook | FACEBOOK_ORGANIC |
| referrer là công cụ tìm kiếm (google., bing., coccoc.) | GOOGLE_ORGANIC (gộp search organic) |
| referrer khác domain | REFERRAL |
| không referrer, không UTM | DIRECT |

UTM được lưu ở client theo mô hình **first-touch trong 30 ngày** (localStorage, chỉ chứa UTM/click id – không có dữ liệu cá nhân) `[CẦN XÁC NHẬN first-touch hay last-touch]`.
