import { NextResponse } from "next/server";
import { submitSubscriptionPaymentSchema } from "@bajaaj/shared";
import { getAuthedUser, requireRole, supabaseAsUser } from "@/server/auth";
import { errorResponse } from "@/server/api-response";

/** GET /api/drivers/subscription — current + past subscriptions for this driver. */
export async function GET(request: Request) {
  try {
    const user = await getAuthedUser(request);
    requireRole(user, "DRIVER");
    const supabase = supabaseAsUser(request);
    const { data, error } = await supabase
      .from("driver_subscriptions")
      .select("*, subscription_plans(code, name, price_santim, duration_days)")
      .eq("driver_id", user.id)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return NextResponse.json({ subscriptions: data });
  } catch (err) {
    return errorResponse(err);
  }
}

/** POST /api/drivers/subscription — driver submits a manual payment
 *  (reference number + optional receipt) for admin review. */
export async function POST(request: Request) {
  try {
    const user = await getAuthedUser(request);
    requireRole(user, "DRIVER");
    const body = submitSubscriptionPaymentSchema.parse(await request.json());
    const supabase = supabaseAsUser(request);
    const { data, error } = await supabase.rpc("submit_subscription_payment", {
      p_plan_code: body.planCode,
      p_reference_number: body.referenceNumber,
      p_receipt_path: body.receiptPath ?? null,
    });
    if (error) throw error;
    return NextResponse.json({ subscription: data }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
