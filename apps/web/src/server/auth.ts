import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "./env";
import type { UserRole } from "@bajaaj/shared";

export class UnauthorizedError extends Error {
  constructor(message = "Unauthorized") {
    super(message);
    this.name = "UnauthorizedError";
  }
}
export class ForbiddenError extends Error {
  constructor(message = "Forbidden") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export interface AuthedUser {
  id: string;
  role: UserRole;
  status: "ACTIVE" | "SUSPENDED";
}

/**
 * Verifies the bearer token on an incoming request against Supabase Auth,
 * then reads the user's role from `profiles` using the service-role client
 * (never trusting any role claim the client might have sent).
 */
export async function getAuthedUser(request: Request): Promise<AuthedUser> {
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) throw new UnauthorizedError("Missing bearer token");

  // Verify the JWT against Supabase Auth using the anon key + the caller's token.
  const asUser = createClient(env.supabaseUrl, env.supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: userData, error: userErr } = await asUser.auth.getUser(token);
  if (userErr || !userData.user) throw new UnauthorizedError("Invalid or expired token");

  const { createClient: createAdminClient } = await import("@supabase/supabase-js");
  const admin = createAdminClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: profile, error: profileErr } = await admin
    .from("profiles")
    .select("id, role, status")
    .eq("id", userData.user.id)
    .single();
  if (profileErr || !profile) throw new UnauthorizedError("No profile for this user");
  if (profile.status === "SUSPENDED") throw new ForbiddenError("Account suspended");

  return { id: profile.id, role: profile.role, status: profile.status };
}

/** Throws ForbiddenError unless the authed user has one of the allowed roles. */
export function requireRole(user: AuthedUser, ...roles: UserRole[]): void {
  if (!roles.includes(user.role)) {
    throw new ForbiddenError(`Requires role: ${roles.join(" or ")}`);
  }
}

/** Returns a client that calls Postgres AS this user, so RLS + SECURITY DEFINER
 *  functions apply exactly as they would from the mobile app. Prefer this over
 *  supabaseAdmin() for anything that isn't explicitly an admin-only write. */
export function supabaseAsUser(request: Request) {
  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
