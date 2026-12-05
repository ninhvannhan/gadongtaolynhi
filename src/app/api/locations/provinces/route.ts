import { NextResponse } from "next/server";
import { listProvinces } from "@/modules/location/server/queries";

/** GET /api/locations/provinces – 34 tỉnh/thành đang hoạt động (dữ liệu do Admin/script import). */
export async function GET() {
  return NextResponse.json(await listProvinces(), { headers: { "Cache-Control": "public, max-age=300" } });
}
