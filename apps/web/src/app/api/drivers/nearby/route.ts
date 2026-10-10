import { NextResponse } from "next/server";
import { getAuthedUser, requireRole } from "@/server/auth";
import { supabaseAdmin } from "@/server/supabase-admin";
import { errorResponse } from "@/server/api-response";

/** GET /api/drivers/nearby?lat=&lng=&radius_m= — admin/ops visibility into
 *  currently online drivers near a point. Not used by the matching algorithm
 *  itself (that lives inside request_ride()); this is for support/ops tooling. */
export async function GET(request: Request) {
  try {
    const user = await getAuthedUser(request);
    requireRole(user, "ADMIN");
    const { searchParams } = new URL(request.url);
    const lat = Number(searchParams.get("lat"));
    const lng = Number(searchParams.get("lng"));
    const radiusM = Number(searchParams.get("radius_m") ?? "3000");
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json({ error: "lat and lng are required" }, { status: 400 });
    }
    const admin = supabaseAdmin();
    const { data, error } = await admin.rpc("drivers_within_radius", {
      p_lat: lat,
      p_lng: lng,
      p_radius_m: radiusM,
    });
    if (error) throw error;
    return NextResponse.json({ drivers: data });
  } catch (err) {
    return errorResponse(err);
  }
}
