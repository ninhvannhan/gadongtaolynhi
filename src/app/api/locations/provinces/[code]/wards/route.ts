import { NextResponse } from "next/server";
import { listWards } from "@/modules/location/server/queries";

/** GET /api/locations/provinces/{code}/wards – danh sách phường/xã đang hoạt động (api-specification §2). */
export async function GET(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  if (!/^[0-9A-Za-z]{1,10}$/.test(code)) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Mã tỉnh/thành không hợp lệ" } },
      { status: 400 },
    );
  }
  const wards = await listWards(code);
  return NextResponse.json(wards, { headers: { "Cache-Control": "public, max-age=300" } });
}
