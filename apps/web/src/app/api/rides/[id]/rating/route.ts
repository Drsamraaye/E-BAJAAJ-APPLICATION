import { NextResponse } from "next/server";
import { ratingSchema } from "@bajaaj/shared";
import { getAuthedUser, requireRole, supabaseAsUser } from "@/server/auth";
import { errorResponse } from "@/server/api-response";

/** POST /api/rides/:id/rating — passenger rates a completed ride, once. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthedUser(request);
    requireRole(user, "PASSENGER");
    const { stars, comment } = ratingSchema.parse(await request.json());
    const supabase = supabaseAsUser(request);
    const { data, error } = await supabase.rpc("submit_rating", {
      p_ride_id: id,
      p_stars: stars,
      p_comment: comment ?? null,
    });
    if (error) throw error;
    return NextResponse.json({ rating: data }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
