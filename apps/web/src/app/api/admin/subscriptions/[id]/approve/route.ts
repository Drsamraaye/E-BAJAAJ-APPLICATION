import { NextResponse } from "next/server";
import { getAuthedUser, requireRole, supabaseAsUser } from "@/server/auth";
import { errorResponse } from "@/server/api-response";

/** POST /api/admin/subscriptions/:id/approve — :id is a subscription_payments.id.
 *  Runs through the RPC (not raw table writes) so the start/end date math in
 *  approve_subscription_payment() — including queuing after an existing active
 *  period — is the single source of truth. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthedUser(request);
    requireRole(user, "ADMIN");
    const supabase = supabaseAsUser(request);
    const { data, error } = await supabase.rpc("approve_subscription_payment", { p_payment_id: id });
    if (error) throw error;
    return NextResponse.json({ subscription: data });
  } catch (err) {
    return errorResponse(err);
  }
}
