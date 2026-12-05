/**
 * Logger JSON (pino) ra stdout – Docker/Nginx thu log. Redact dữ liệu cá nhân & bí mật:
 * không bao giờ ghi SĐT, tên, địa chỉ khách, mật khẩu, token vào log.
 */
import pino from "pino";

const SENSITIVE = [
  "phone",
  "customerName",
  "name",
  "address",
  "note",
  "email",
  "password",
  "token",
  "cookie",
];

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === "test" ? "silent" : "info"),
  base: { app: "gdt" },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: [
      ...SENSITIVE,
      ...SENSITIVE.map((k) => `*.${k}`),
      "req.headers.cookie",
      "req.headers.authorization",
    ],
    censor: "[redacted]",
  },
});
