// Fails fast at startup instead of leaking a confusing runtime error later.
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

export const env = {
  supabaseUrl: required("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseAnonKey: required("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  // SERVICE ROLE KEY: server-only. Never import this file from a "use client" component.
  supabaseServiceRoleKey: required("SUPABASE_SERVICE_ROLE_KEY"),
};
