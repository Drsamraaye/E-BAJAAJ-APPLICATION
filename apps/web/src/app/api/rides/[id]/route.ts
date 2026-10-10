import { NextResponse } from "next/server";
import { getAuthedUser, supabaseAsUser } from "@/server/auth";
import { errorResponse } from "@/server/api-response";

/** GET /api/rides/:id — RLS guarantees only the passenger, the assigned
 *  driver, or an admin can read this row; everyone else gets zero rows. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await getAuthedUser(request);
    const supabase = supabaseAsUser(request);
    const { data, error } = await supabase.from("rides").select("*").eq("id", id).single();
    if (error) throw error;
    return NextResponse.json({ ride: data });
  } catch (err) {
    return errorResponse(err);
  }
}
