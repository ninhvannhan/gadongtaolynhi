/** Chỉ hiện khi CONTENT_PREVIEW=true (dev/staging) – nhắc rằng trang đang hiện nội dung chưa xuất bản. */
export function PreviewBanner() {
  return (
    <div role="note" className="bg-warning-50 text-warning-700 border-b border-[#F1DDA6] text-[0.85rem]">
      <p className="container-page py-2">
        <strong>Chế độ xem trước</strong> – đang hiển thị cả sản phẩm chưa có giá/chưa xuất bản và FAQ nháp.
        Trang thật chỉ hiện nội dung đã xuất bản.
      </p>
    </div>
  );
}
