// POST /api/admin/drivers/:id/reject - admin rejects a driver application with a reason.
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthedUser, requireRole } from "@/server/auth";
import { supabaseAdmin } from "@/server/supabase-admin";
import { errorResponse } from "@/server/api-response";

const bodySchema = z.object({ reason: z.string().trim().min(3).max(300) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthedUser(request);
    requireRole(user, "ADMIN");
    const { reason } = bodySchema.parse(await request.json());
    const admin = supabaseAdmin();
    const { error } = await admin
      .from("drivers")
      .update({ approval_status: "REJECTED", rejection_reason: reason })
      .eq("id", id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
