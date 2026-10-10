import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthedUser, requireRole } from "@/server/auth";
import { supabaseAdmin } from "@/server/supabase-admin";
import { errorResponse } from "@/server/api-response";

const bodySchema = z.object({
  baseFareSantim: z.number().int().min(0),
  perKmSantim: z.number().int().min(0),
  perMinuteSantim: z.number().int().min(0).default(0),
  minimumFareSantim: z.number().int().min(0),
  cancellationFeeSantim: z.number().int().min(0).default(0),
});

/** GET current pricing config. */
export async function GET(request: Request) {
  try {
    const user = await getAuthedUser(request);
    requireRole(user, "ADMIN");
    const admin = supabaseAdmin();
    const { data, error } = await admin
      .from("pricing_configs")
      .select("*")
      .lte("active_from", new Date().toISOString())
      .order("active_from", { ascending: false })
      .limit(1)
      .single();
    if (error) throw error;
    return NextResponse.json({ pricing: data });
  } catch (err) {
    return errorResponse(err);
  }
}

/** POST — publish a new pricing config, effective immediately. Pricing is
 *  versioned (insert-only): old rides keep referencing their original config. */
export async function POST(request: Request) {
  try {
    const user = await getAuthedUser(request);
    requireRole(user, "ADMIN");
    const body = bodySchema.parse(await request.json());
    const admin = supabaseAdmin();
    const { data, error } = await admin
      .from("pricing_configs")
      .insert({
        base_fare_santim: body.baseFareSantim,
        per_km_santim: body.perKmSantim,
        per_minute_santim: body.perMinuteSantim,
        minimum_fare_santim: body.minimumFareSantim,
        cancellation_fee_santim: body.cancellationFeeSantim,
        created_by: user.id,
      })
      .select()
      .single();
    if (error) throw error;
    return NextResponse.json({ pricing: data }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
