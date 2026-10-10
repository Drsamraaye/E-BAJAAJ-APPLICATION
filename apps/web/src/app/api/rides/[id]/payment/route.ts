import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthedUser, requireRole, supabaseAsUser } from "@/server/auth";
import { errorResponse } from "@/server/api-response";

const bodySchema = z.object({ method: z.enum(["CASH", "DIRECT_TRANSFER"]) });

/** POST /api/rides/:id/payment — driver confirms the passenger paid them
 *  directly. This is informational: the platform takes no cut of ride fares. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthedUser(request);
    requireRole(user, "DRIVER");
    const { method } = bodySchema.parse(await request.json());
    const supabase = supabaseAsUser(request);
    const { data, error } = await supabase.rpc("confirm_ride_payment", {
      p_ride_id: id,
      p_method: method,
    });
    if (error) throw error;
    return NextResponse.json({ payment: data });
  } catch (err) {
    return errorResponse(err);
  }
}
