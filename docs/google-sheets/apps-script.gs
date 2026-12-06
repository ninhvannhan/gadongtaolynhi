/**
 * Trại Gà Lý Nhi – nhận yêu cầu đặt hàng mới từ website vào Google Trang tính (D-052).
 * Cách cài: docs/google-sheets.md. Dán toàn bộ file này vào Tiện ích mở rộng → Apps Script.
 *
 * Bảo mật: website gửi kèm khóa bí mật; sai khóa → từ chối. Không chia sẻ khóa và URL Web App.
 */

// Dán giá trị GOOGLE_SHEETS_SECRET (giống hệt trong cấu hình website) vào giữa hai dấu nháy:
const SECRET = 'DAN_GOOGLE_SHEETS_SECRET_VAO_DAY';

// Tên trang (tab) nhận dữ liệu – tự tạo nếu chưa có.
const SHEET_NAME = 'Đơn hàng';

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (!body || SECRET.length < 16 || body.secret !== SECRET) return json_({ ok: false, error: 'unauthorized' });
    if (!Array.isArray(body.header) || !Array.isArray(body.row)) return json_({ ok: false, error: 'bad_request' });

    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);

      if (sheet.getLastRow() === 0) {
        sheet.getRange(1, 1, 1, body.header.length).setValues([body.header]).setFontWeight('bold');
        sheet.setFrozenRows(1);
      }

      // Website có thể gửi lại khi lỗi mạng → mã yêu cầu đã có thì bỏ qua (không tạo dòng trùng).
      const code = String(body.row[0]);
      const last = sheet.getLastRow();
      if (last > 1) {
        const found = sheet.getRange(2, 1, last - 1, 1).createTextFinder(code).matchEntireCell(true).findNext();
        if (found) return json_({ ok: true, duplicate: true });
      }

      // Ô chữ để định dạng văn bản (giữ số 0 đầu SĐT, không tính công thức); thêm dấu ' trước chữ
      // bắt đầu bằng = + @ để chắc chắn không thành công thức. Ô số (tạm tính) định dạng tiền.
      const values = body.row.map(function (v) {
        if (typeof v === 'number') return v;
        const s = v === null || v === undefined ? '' : String(v);
        return /^[=+@]/.test(s) ? "'" + s : s;
      });
      const formats = body.row.map(function (v) {
        return typeof v === 'number' ? '#,##0' : '@';
      });
      const range = sheet.getRange(last + 1, 1, 1, values.length);
      range.setNumberFormats([formats]);
      range.setValues([values]);
      range.setVerticalAlignment('top').setWrap(true);
    } finally {
      lock.releaseLock();
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: 'script_error' });
  }
}

/** Mở URL Web App bằng trình duyệt để kiểm tra script đã chạy. */
function doGet() {
  return json_({ ok: true, service: 'trai-ga-ly-nhi-orders' });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
