import "server-only";
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { env } from "@/server/env";

/** Session-aware server client for Server Components/Actions in the admin
 *  dashboard, reading the Supabase auth cookie. Distinct from auth.ts, which
 *  verifies a bearer token for the JSON API used by the mobile app. */
export async function supabaseServerSession() {
  const cookieStore = await cookies();
  return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
        for (const { name, value, options } of list) {
          cookieStore.set(name, value, options);
        }
      },
    },
  });
}

/** Loads the current admin session's profile, or null if not an admin. */
export async function requireAdminSession() {
  const supabase = await supabaseServerSession();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile || profile.role !== "ADMIN") return null;
  return profile;
}
