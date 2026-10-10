/** @type {import('next').NextConfig} */
const nextConfig = {
  // Service-role key must never reach the client bundle; keep it unprefixed
  // and only read inside server-only modules (src/server/supabase-admin.ts).
  experimental: { serverActions: { allowedOrigins: ["*"] } },
};
export default nextConfig;
