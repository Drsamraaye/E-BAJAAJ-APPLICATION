import { NextResponse } from "next/server";
import { getAuthedUser, requireRole } from "@/server/auth";
import { supabaseAdmin } from "@/server/supabase-admin";
import { errorResponse } from "@/server/api-response";

/** GET /api/admin/drivers?status=PENDING — list drivers for review. */
export async function GET(request: Request) {
  try {
    const user = await getAuthedUser(request);
    requireRole(user, "ADMIN");
    const status = new URL(request.url).searchParams.get("status");
    const admin = supabaseAdmin();
    let query = admin
      .from("drivers")
      .select("*, profiles(full_name, phone, status), vehicles(plate_number, model, color, verified_at)")
      .order("created_at", { ascending: false });
    if (status) query = query.eq("approval_status", status);
    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json({ drivers: data });
  } catch (err) {
    return errorResponse(err);
  }
}
