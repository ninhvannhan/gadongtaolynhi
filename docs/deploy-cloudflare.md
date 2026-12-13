# Triển khai lên Cloudflare Workers (tên miền miễn phí `.workers.dev`) – D-051

Các tài khoản (GitHub, Neon, Cloudflare) do **chủ tự tạo và tự đăng nhập**. Không gửi mật khẩu,
chuỗi kết nối hay khóa bí mật cho người khác, kể cả trợ lý AI.

## Kiến trúc

| Thành phần | Dịch vụ | Gói |
|---|---|---|
| Mã nguồn | GitHub (repo **riêng tư**) | Free |
| Web + API + Admin | Cloudflare Workers (OpenNext), `https://trai-ga-ly-nhi.<tên-tài-khoản>.workers.dev` | Free (giới hạn bên dưới) |
| Database | Neon Postgres | Free |

**Giới hạn gói Workers Free:**
- 10 ms CPU cho mỗi request. Đăng nhập Admin (mã hóa mật khẩu argon2id bằng JS thuần) tốn khoảng 1 giây CPU, nên **có thể bị Cloudflare chặn (lỗi 1102)**. Trang bán hàng thường nhẹ hơn, nhưng thỉnh thoảng vẫn có thể vượt mức.
- Gói Workers Paid (5 USD/tháng) bỏ giới hạn này. Việc nâng gói do chủ tự quyết định và tự thanh toán.
- Dung lượng Worker (nén) tối đa 3 MB. Bản hiện tại khoảng 2,45 MB.

**Khác với bản chạy trên máy chủ Node:**
- Không có cache dữ liệu: mỗi lượt xem đọc trực tiếp từ DB, Admin sửa xong là thấy ngay.
- Không có cron `jobs:maintenance`. Thông báo Telegram vẫn gửi ngay khi có yêu cầu mới. Thông báo gửi lỗi sẽ không tự gửi lại, và bản ghi rate limit/phiên hết hạn không tự dọn (dữ liệu nhỏ, không ảnh hưởng chạy thử).
- Email SMTP chưa được kiểm chứng trên Workers. Khi chạy thử, nên dùng Telegram.

## Bước 1 – Database Neon (chủ làm)

1. Đăng ký tại https://neon.tech (gói Free), tạo project ở region **Singapore (AWS ap-southeast-1)**.
2. Vào **Connect**, bật **Connection pooling**, rồi sao chép chuỗi kết nối. Chuỗi có dạng `postgresql://…-pooler…/neondb?sslmode=require`.

## Bước 2 – File `.env.cloud` trên máy (chủ làm, KHÔNG commit, đã nằm trong .gitignore)

Tạo file `.env.cloud` ở thư mục dự án với nội dung:

```
DATABASE_URL=<chuỗi kết nối Neon ở bước 1>
SITE_URL=https://trai-ga-ly-nhi.<tên-tài-khoản>.workers.dev
SESSION_SECRET=<chuỗi ngẫu nhiên ≥ 32 ký tự>
IP_HASH_SALT=<chuỗi ngẫu nhiên ≥ 16 ký tự>
ROBOTS_ALLOW_INDEX=false
# Tùy chọn – nhận thông báo đơn mới qua Telegram:
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
# Tùy chọn – tự ghi đơn mới vào Google Trang tính (docs/google-sheets.md):
GOOGLE_SHEETS_WEBHOOK_URL=
GOOGLE_SHEETS_SECRET=
```

Tạo chuỗi ngẫu nhiên, mỗi lần chạy ra một chuỗi khác:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Lúc đầu chưa biết `<tên-tài-khoản>`. Có thể để tạm, sau bước 5 sửa lại cả ở file này và trên Cloudflare.

## Bước 3 – Dựng database trên Neon (chủ chạy trên máy)

```powershell
npm run cloud:db:deploy
```
```powershell
npm run cloud:copy-content
```
```powershell
npm run cloud:create-owner
```

- `cloud:db:deploy` tạo bảng.
- `cloud:copy-content` chép nội dung đang có ở máy lên Neon: sản phẩm và giá, FAQ, cài đặt website (hotline, địa chỉ), địa giới 63 tỉnh, các trang nội dung. Lệnh này **không** chép tài khoản, khách hàng hay yêu cầu thử.
- `cloud:create-owner` tạo tài khoản chủ trên Neon. Mật khẩu nhập trực tiếp trong terminal và không hiện ra màn hình.

## Bước 4 – GitHub

1. Chủ tạo repo **Private** rỗng trên github.com (không tick README/.gitignore), ví dụ `trai-ga-ly-nhi`.
2. Đẩy code lên. Nếu Git hỏi đăng nhập, chủ tự đăng nhập trong cửa sổ của Git Credential Manager:

```powershell
git remote add origin https://github.com/<tài-khoản>/trai-ga-ly-nhi.git
```
```powershell
git push -u origin main
```

## Bước 5 – Cloudflare (chủ làm trên dashboard)

1. Đăng ký https://dash.cloudflare.com (gói Free).
2. Vào **Workers & Pages → Create → Import a repository**, kết nối GitHub và chọn repo.
3. Cấu hình:
   - **Project name:** `trai-ga-ly-nhi` (phải trùng `name` trong `wrangler.jsonc`)
   - **Build command:** `npm run cf:build`
   - **Deploy command:** `npx opennextjs-cloudflare deploy`
   - **Root directory:** để trống
4. Vào **Settings → Variables and Secrets**, thêm dạng **Secret** các biến trong `.env.cloud`. Mục build không cần biến nào.
5. Bấm Deploy. Xong sẽ có địa chỉ `https://trai-ga-ly-nhi.<tên-tài-khoản>.workers.dev`. Cập nhật `SITE_URL` cho đúng địa chỉ này, rồi Deploy lại.

Sau đó, mỗi lần đẩy code lên nhánh `main`, Cloudflare tự build và cập nhật.

## Chạy thử bản Workers trên máy

```powershell
npm run cf:preview
```

Lệnh này build rồi chạy bằng workerd ở http://localhost:8787, dùng DB trong `.env`.
- DB dev (PGlite) chỉ nhận 1 kết nối, nên phải tắt `npm run dev` / `npm run start` trước.
  - Vì giới hạn này, khi nhiều yêu cầu đến cùng lúc, các câu truy vấn có thể lẫn vào nhau và trả lỗi 500 (`portal "" does not exist`, `bind message supplies…`).
  - Đây chỉ là giới hạn của DB thử trên máy; Postgres thật (Neon) không bị.
- `cf:build` ghi đè thư mục `.next`. Muốn chạy lại `npm run start` (bản Node), phải `npm run build` lại trước.
- Trên Windows, OpenNext build bằng webpack thay cho Turbopack, vì Turbopack cần quyền tạo symlink (Developer Mode).
