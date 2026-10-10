import { NextResponse } from "next/server";
import { getAuthedUser, requireRole, supabaseAsUser } from "@/server/auth";
import { errorResponse } from "@/server/api-response";

/** GET /api/drivers/offers — this driver's pending, unexpired ride offers with
 *  the ride details needed to decide (RLS limits rows to the caller's own). */
export async function GET(request: Request) {
  try {
    const user = await getAuthedUser(request);
    requireRole(user, "DRIVER");
    const supabase = supabaseAsUser(request);
    const { data, error } = await supabase
      .from("ride_offers")
      .select("ride_id, expires_at, rides(pickup_address, dropoff_address, estimated_distance_m, fare_quote_santim)")
      .eq("driver_id", user.id)
      .eq("status", "PENDING")
      .gt("expires_at", new Date().toISOString())
      .order("offered_at", { ascending: true });
    if (error) throw error;
    return NextResponse.json({ offers: data });
  } catch (err) {
    return errorResponse(err);
  }
}
