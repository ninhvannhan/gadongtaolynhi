import { NextResponse } from "next/server";
import { listDistricts } from "@/modules/location/server/queries";

/** GET /api/locations/provinces/{code}/districts – quận/huyện đang hoạt động của tỉnh (D-050). */
export async function GET(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  if (!/^\d{2}$/.test(code)) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Mã tỉnh/thành không hợp lệ" } },
      { status: 400 },
    );
  }
  const districts = await listDistricts(code);
  return NextResponse.json(districts, { headers: { "Cache-Control": "public, max-age=300" } });
}
