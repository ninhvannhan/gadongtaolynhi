import "server-only";
import { permanentRedirect, redirect } from "next/navigation";
import { findRedirect } from "@/modules/content/server/queries";

/** Gọi trước notFound(): nếu đường dẫn có chuyển hướng do Admin cấu hình thì chuyển (301/302). */
export async function redirectIfConfigured(path: string): Promise<void> {
  const r = await findRedirect(path);
  if (!r) return;
  if (r.status === 301) permanentRedirect(r.to);
  redirect(r.to);
}
