import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "./env";

/**
 * Service-role client. Bypasses RLS entirely — use ONLY inside route handlers,
 * after the caller's identity has been verified with getAuthedUser(). Never
 * import this into a client component or expose its result unfiltered.
 */
export function supabaseAdmin() {
  return createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
