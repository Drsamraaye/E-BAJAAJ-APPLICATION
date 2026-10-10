import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthedUser, supabaseAsUser } from "@/server/auth";
import { errorResponse } from "@/server/api-response";

const bodySchema = z.object({ reason: z.string().trim().max(300).optional() });

/** POST /api/rides/:id/cancel — passenger or driver. transition_ride() checks
 *  ownership and that cancellation is still allowed at the ride's current state
 *  (a trip already in progress cannot be cancelled, only completed). */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthedUser(request);
    const { reason } = bodySchema.parse(await request.json().catch(() => ({})));
    const to = user.role === "DRIVER" ? "CANCELLED_BY_DRIVER" : "CANCELLED_BY_PASSENGER";
    const supabase = supabaseAsUser(request);
    const { data, error } = await supabase.rpc("transition_ride", {
      p_ride_id: id,
      p_to: to,
      p_reason: reason ?? null,
    });
    if (error) throw error;
    return NextResponse.json({ ride: data });
  } catch (err) {
    return errorResponse(err);
  }
}
