import { NextResponse } from "next/server";
import { getAuthedUser, requireRole, supabaseAsUser } from "@/server/auth";
import { errorResponse } from "@/server/api-response";

/** POST /api/rides/:id/complete — driver-only step transition to TRIP_COMPLETED.
 *  transition_ride() re-checks actor + current state server-side regardless
 *  of what this route claims; this handler is a thin, typed wrapper. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthedUser(request);
    requireRole(user, "DRIVER");
    const supabase = supabaseAsUser(request);
    const { data, error } = await supabase.rpc("transition_ride", {
      p_ride_id: id,
      p_to: "TRIP_COMPLETED",
    });
    if (error) throw error;
    return NextResponse.json({ ride: data });
  } catch (err) {
    return errorResponse(err);
  }
}
