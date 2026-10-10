import { NextResponse } from "next/server";
import { getAuthedUser, requireRole, supabaseAsUser } from "@/server/auth";
import { errorResponse } from "@/server/api-response";

/** POST /api/rides/:id/reject — driver declines their pending offer for this ride. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthedUser(request);
    requireRole(user, "DRIVER");
    const supabase = supabaseAsUser(request);
    const { error } = await supabase.rpc("reject_ride_offer", { p_ride_id: id });
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
