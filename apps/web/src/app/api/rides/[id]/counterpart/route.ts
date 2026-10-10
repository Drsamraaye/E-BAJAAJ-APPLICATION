// GET /api/rides/:id/counterpart - the other person on this ride (driver for a passenger, passenger for a driver).
import { NextResponse } from "next/server";
import { getAuthedUser, supabaseAsUser } from "@/server/auth";
import { errorResponse } from "@/server/api-response";

/** Visibility is enforced inside ride_counterpart(): only the ride's own passenger or driver, and only
 *  once a driver is assigned. Strangers get 403; rides still searching get 404. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await getAuthedUser(request);
    const supabase = supabaseAsUser(request);
    const { data, error } = await supabase.rpc("ride_counterpart", { p_ride_id: id });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    return NextResponse.json({ counterpart: row ?? null });
  } catch (err) {
    return errorResponse(err);
  }
}
