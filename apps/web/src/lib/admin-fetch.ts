import "server-only";
import { headers } from "next/headers";
import { supabaseServerSession } from "./supabase-server-session";

/** Calls our own API routes from a Server Component, forwarding the admin's
 *  access token as a bearer token so the usual getAuthedUser() guard applies
 *  the same way it would for the mobile app. */
export async function adminFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const supabase = await supabaseServerSession();
  const { data: { session } } = await supabase.auth.getSession();
  const h = await headers();
  const host = h.get("host");
  const protocol = host?.startsWith("localhost") ? "http" : "https";
  const res = await fetch(`${protocol}://${host}${path}`, {
    ...init,
    headers: {
      ...init?.headers,
      Authorization: `Bearer ${session?.access_token ?? ""}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Request to ${path} failed: ${res.status}`);
  return res.json();
}
