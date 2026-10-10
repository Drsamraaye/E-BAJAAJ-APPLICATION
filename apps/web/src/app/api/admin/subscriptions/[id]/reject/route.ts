// POST /api/admin/subscriptions/:id/reject - admin rejects a subscription payment with a reason.
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthedUser, requireRole, supabaseAsUser } from "@/server/auth";
import { errorResponse } from "@/server/api-response";

const bodySchema = z.object({ reason: z.string().trim().min(3).max(300) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthedUser(request);
    requireRole(user, "ADMIN");
    const { reason } = bodySchema.parse(await request.json());
    const supabase = supabaseAsUser(request);
    const { data, error } = await supabase.rpc("reject_subscription_payment", {
      p_payment_id: id,
      p_reason: reason,
    });
    if (error) throw error;
    return NextResponse.json({ subscription: data });
  } catch (err) {
    return errorResponse(err);
  }
}
