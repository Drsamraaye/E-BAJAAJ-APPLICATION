import { NextResponse } from "next/server";
import { getAuthedUser, requireRole } from "@/server/auth";
import { supabaseAdmin } from "@/server/supabase-admin";
import { errorResponse } from "@/server/api-response";

/** GET /api/admin/subscriptions?status=PENDING_VERIFICATION — payment review queue. */
export async function GET(request: Request) {
  try {
    const user = await getAuthedUser(request);
    requireRole(user, "ADMIN");
    const status = new URL(request.url).searchParams.get("status") ?? "PENDING_VERIFICATION";
    const admin = supabaseAdmin();
    const { data, error } = await admin
      .from("subscription_payments")
      .select("*, driver_subscriptions!inner(status, plan_id, subscription_plans(code, name)), drivers(profiles(full_name, phone))")
      .eq("driver_subscriptions.status", status)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return NextResponse.json({ payments: data });
  } catch (err) {
    return errorResponse(err);
  }
}
