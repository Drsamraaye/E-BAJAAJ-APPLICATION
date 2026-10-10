import { NextResponse } from "next/server";
import { getAuthedUser, requireRole } from "@/server/auth";
import { supabaseAdmin } from "@/server/supabase-admin";
import { errorResponse } from "@/server/api-response";

/** POST /api/admin/drivers/:id/approve — approve driver + verify their vehicle.
 *  Uses the service-role client because this is an admin-only write that RLS
 *  deliberately allows only for role = ADMIN (checked again here anyway). */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthedUser(request);
    requireRole(user, "ADMIN");
    const admin = supabaseAdmin();

    const { error: driverErr } = await admin
      .from("drivers")
      .update({ approval_status: "APPROVED", approved_by: user.id, approved_at: new Date().toISOString() })
      .eq("id", id);
    if (driverErr) throw driverErr;

    const { error: vehicleErr } = await admin
      .from("vehicles")
      .update({ verified_at: new Date().toISOString(), verified_by: user.id })
      .eq("driver_id", id);
    if (vehicleErr) throw vehicleErr;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
