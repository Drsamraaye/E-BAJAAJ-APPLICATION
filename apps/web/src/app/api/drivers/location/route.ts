import { NextResponse } from "next/server";
import { driverLocationSchema } from "@bajaaj/shared";
import { getAuthedUser, requireRole, supabaseAsUser } from "@/server/auth";
import { errorResponse } from "@/server/api-response";

/** POST /api/drivers/location — upsert last-known position only (no history
 *  table), matching the "don't write GPS at high frequency" rule. The mobile
 *  client should throttle calls to roughly every 5-10s or 20-30m moved. */
export async function POST(request: Request) {
  try {
    const user = await getAuthedUser(request);
    requireRole(user, "DRIVER");
    const body = driverLocationSchema.parse(await request.json());
    const supabase = supabaseAsUser(request);
    const { error } = await supabase.rpc("update_driver_location", {
      p_lat: body.lat,
      p_lng: body.lng,
      p_heading: body.heading ?? null,
      p_speed_mps: body.speedMps ?? null,
    });
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
