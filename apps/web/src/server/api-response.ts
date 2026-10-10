import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ForbiddenError, UnauthorizedError } from "./auth";

/** Turns any thrown error into a safe, consistent JSON response.
 *  Raw database/internal errors are never sent to the client. */
export function errorResponse(err: unknown): NextResponse {
  if (err instanceof UnauthorizedError) {
    return NextResponse.json({ error: err.message }, { status: 401 });
  }
  if (err instanceof ForbiddenError) {
    return NextResponse.json({ error: err.message }, { status: 403 });
  }
  if (err instanceof ZodError) {
    return NextResponse.json({ error: "Invalid input", issues: err.flatten() }, { status: 400 });
  }
  if (err && typeof err === "object" && "code" in err) {
    // Supabase/Postgres error surfaced via RPC — map a few known codes, otherwise generic 400.
    const code = (err as { code?: string }).code;
    const message = (err as { message?: string }).message ?? "Request failed";
    if (code === "P0002") return NextResponse.json({ error: message }, { status: 404 });
    if (code === "42501") return NextResponse.json({ error: message }, { status: 403 });
    if (code === "23505") return NextResponse.json({ error: message }, { status: 409 });
    return NextResponse.json({ error: message }, { status: 400 });
  }
  console.error("Unhandled API error:", err);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
