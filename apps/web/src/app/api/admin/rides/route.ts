import { NextResponse } from "next/server";
import { getAuthedUser, requireRole } from "@/server/auth";
import { supabaseAdmin } from "@/server/supabase-admin";
import { errorResponse } from "@/server/api-response";

/** GET /api/admin/rides?status=&limit= — ride monitoring/search for ops. */
export async function GET(request: Request) {
  try {
    const user = await getAuthedUser(request);
    requireRole(user, "ADMIN");
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const limit = Math.min(Number(searchParams.get("limit") ?? "50"), 200);

    const admin = supabaseAdmin();
    let query = admin
      .from("rides")
      .select("*, passenger:profiles!rides_passenger_id_fkey(full_name, phone), payments(status, method, amount_santim)")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (status) query = query.eq("status", status);
    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json({ rides: data });
  } catch (err) {
    return errorResponse(err);
  }
}
