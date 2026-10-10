import { NextResponse } from "next/server";
import { getAuthedUser, requireRole, supabaseAsUser } from "@/server/auth";
import { errorResponse } from "@/server/api-response";

/** POST /api/rides/:id/accept — driver accepts one of their pending offers.
 *  `accept_ride_offer()` is the atomic guard against two drivers both winning. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthedUser(request);
    requireRole(user, "DRIVER");
    const supabase = supabaseAsUser(request);
    const { data, error } = await supabase.rpc("accept_ride_offer", { p_ride_id: id });
    if (error) throw error;
    return NextResponse.json({ ride: data });
  } catch (err) {
    return errorResponse(err);
  }
}
