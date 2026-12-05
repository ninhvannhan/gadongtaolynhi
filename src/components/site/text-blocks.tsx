/**
 * Hiển thị văn bản thuần do Admin nhập: tách đoạn theo dòng trống. KHÔNG render HTML
 * (tránh XSS). Định dạng phong phú hơn (Markdown) sẽ quyết định ở Phase 5.
 */
export function TextBlocks({ text, className }: { text: string; className?: string }) {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  return (
    <div className={className}>
      {paragraphs.map((p, i) => (
        <p key={i} className="mb-4 whitespace-pre-line text-brown-700 last:mb-0">
          {p}
        </p>
      ))}
    </div>
  );
}
