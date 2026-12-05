/**
 * Biểu tượng Trại Gà Lý Nhi: gà trống Đông Tảo (chân to) trong huy hiệu tròn đỏ đô – viền vàng.
 * Bản file tĩnh dùng chung hình: src/app/icon.svg (favicon), public/brand/trai-ga-ly-nhi-mark.svg.
 */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      <circle cx="32" cy="32" r="31" fill="#6B1E2E" />
      <circle cx="32" cy="32" r="28" fill="none" stroke="#D9B46A" strokeWidth="1" />
      <g transform="translate(32 33) scale(1.16) translate(-32 -33)">
        <g fill="#D9B46A">
          <path d="M36.2 15.6c-.4-2.6 2.6-3.6 3.8-1.6.6-2.4 3.8-2.2 3.8.4 1.8-1 3.9.6 2.8 2.7L39 18.6z" />
          <path d="M16.4 27.8c-1.4-4.6 1.2-9 5.6-9.4-1.6 2.6-1.6 5.6-.2 8.4 1.8-3.6 5-5.8 8.6-6-2.2 2.4-3 5.4-2.4 8.4 2.6 1.6 6 1.6 8.6-.2 1.2-1.2 1.4-3 .6-4.6-1.2-2.8.4-6.2 3.6-6.6 2.8-.4 5 1.6 5.4 4l3.2 1.6-3.2 1.2c-.2 2-.8 3.8-1.6 5.4 3 2.6 3.8 6.8 2 10.4-2 3.8-6.4 6-11.2 6.2-6.2.2-12.4-2.6-15.6-7.6-1.8-3-2.4-6.2-2-9.2z" />
          <path d="M27.6 45.6h4.2v4.6l2.4 1.6h-8.6l2-1.6zM35.4 45.2h4.2v5l2.4 1.6h-8.6l2-1.6z" />
        </g>
        <ellipse cx="44.4" cy="27.4" rx="1.3" ry="2" fill="#B8455A" />
        <circle cx="41.6" cy="21.4" r="1" fill="#6B1E2E" />
        <path
          d="M25.6 33.6c4-1.4 9-.6 12 2.2-3.6 1.6-8.4 1.2-12-2.2z"
          fill="none"
          stroke="#6B1E2E"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
