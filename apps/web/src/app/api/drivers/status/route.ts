import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthedUser, requireRole, supabaseAsUser } from "@/server/auth";
import { errorResponse } from "@/server/api-response";

const bodySchema = z.object({ status: z.enum(["OFFLINE", "ONLINE"]) });

/** POST /api/drivers/status — go online/offline. All eligibility checks
 *  (approval, verified vehicle, active subscription) run inside
 *  set_driver_status(), not here. */
export async function POST(request: Request) {
  try {
    const user = await getAuthedUser(request);
    requireRole(user, "DRIVER");
    const { status } = bodySchema.parse(await request.json());
    const supabase = supabaseAsUser(request);
    const { data, error } = await supabase.rpc("set_driver_status", { p_status: status });
    if (error) throw error;
    return NextResponse.json({ driver: data });
  } catch (err) {
    return errorResponse(err);
  }
}
