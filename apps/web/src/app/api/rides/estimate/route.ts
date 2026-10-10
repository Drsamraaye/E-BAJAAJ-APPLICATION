// POST /api/rides/estimate - passenger previews distance, time and fare before confirming a ride.
import { NextResponse } from "next/server";
import { calculateFare, estimateRideSchema } from "@bajaaj/shared";
import { getAuthedUser, requireRole, supabaseAsUser } from "@/server/auth";
import { getCurrentPricing } from "@/server/pricing";
import { getRoute } from "@/server/routing";
import { errorResponse } from "@/server/api-response";

/** The fare shown here is a preview. The binding fare is locked by request_ride()
 *  when the ride is created, using the route and pricing in effect at that moment. */
export async function POST(request: Request) {
  try {
    const user = await getAuthedUser(request);
    requireRole(user, "PASSENGER");
    const body = estimateRideSchema.parse(await request.json());

    const [route, pricing] = await Promise.all([
      getRoute(body.pickup, body.dropoff),
      getCurrentPricing(supabaseAsUser(request)),
    ]);
    const fareSantim = calculateFare(pricing, {
      distanceMeters: route.distanceMeters,
      durationSeconds: route.durationSeconds,
    });
    return NextResponse.json({
      fareSantim,
      distanceMeters: route.distanceMeters,
      durationSeconds: route.durationSeconds,
      routeSource: route.source,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
