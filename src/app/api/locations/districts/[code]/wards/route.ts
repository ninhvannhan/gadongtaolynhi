import { NextResponse } from "next/server";
import { listWardsByDistrict } from "@/modules/location/server/queries";

/** GET /api/locations/districts/{code}/wards – phường/xã đang hoạt động của quận/huyện (D-050). */
export async function GET(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  if (!/^\d{3}$/.test(code)) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Mã quận/huyện không hợp lệ" } },
      { status: 400 },
    );
  }
  const wards = await listWardsByDistrict(code);
  return NextResponse.json(wards, { headers: { "Cache-Control": "public, max-age=300" } });
}
