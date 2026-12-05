import "server-only";
import { getServerEnv } from "./env";

/** Chế độ xem trước nội dung chưa xuất bản (D-026). Luôn false ở production. */
export function isContentPreview(): boolean {
  return getServerEnv().CONTENT_PREVIEW;
}
