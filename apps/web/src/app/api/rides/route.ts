import { NextResponse } from "next/server";
import { createRideSchema } from "@bajaaj/shared";
import { getAuthedUser, requireRole, supabaseAsUser } from "@/server/auth";
import { errorResponse } from "@/server/api-response";
import { getRoute } from "@/server/routing";

/** POST /api/rides — passenger requests a ride. Fare, matching and the
 *  idempotency guard are all computed server-side in `request_ride()`. */
export async function POST(request: Request) {
  try {
    const user = await getAuthedUser(request);
    requireRole(user, "PASSENGER");
    const body = createRideSchema.parse(await request.json());

    // Distance and duration are computed here on the server; the client's numbers are never used.
    const route = await getRoute(body.pickup, body.dropoff);

    const supabase = supabaseAsUser(request);
    const { data, error } = await supabase.rpc("request_ride", {
      p_pickup_lat: body.pickup.lat,
      p_pickup_lng: body.pickup.lng,
      p_pickup_address: body.pickupAddress ?? null,
      p_dropoff_lat: body.dropoff.lat,
      p_dropoff_lng: body.dropoff.lng,
      p_dropoff_address: body.dropoffAddress ?? null,
      p_distance_m: route.distanceMeters,
      p_duration_s: route.durationSeconds,
      p_idempotency_key: body.idempotencyKey,
    });
    if (error) throw error;
    return NextResponse.json({ ride: data }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

/** GET /api/rides — the caller's own rides (passenger or driver), newest first. */
export async function GET(request: Request) {
  try {
    const user = await getAuthedUser(request);
    const supabase = supabaseAsUser(request);
    const column = user.role === "DRIVER" ? "driver_id" : "passenger_id";
    const { data, error } = await supabase
      .from("rides")
      .select("*")
      .eq(column, user.id)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return NextResponse.json({ rides: data });
  } catch (err) {
    return errorResponse(err);
  }
}
