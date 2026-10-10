"use client";
import { createBrowserClient } from "@supabase/ssr";
import { env } from "@/server/env";

/** Browser client for the admin dashboard (email/password session via cookies). */
export function supabaseBrowser() {
  return createBrowserClient(env.supabaseUrl, env.supabaseAnonKey);
}
