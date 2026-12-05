const vnd = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });

/** 1250000 → "1.250.000đ" */
export function formatVnd(amount: number | bigint): string {
  return `${vnd.format(amount)}đ`;
}
