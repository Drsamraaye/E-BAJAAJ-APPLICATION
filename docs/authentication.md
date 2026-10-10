# Authentication

**Passengers and drivers:** phone number + OTP via Supabase Auth
(`supabase.auth.signInWithOtp({ phone })`, then `verifyOtp`). First-time
sign-in has no `profiles` row yet; the app routes to `choose-role` →
`register-passenger` or `register-driver`, which call the
`register_passenger()` / `register_driver()` Postgres functions. These
functions read `auth.uid()` themselves — the client cannot set `role` or any
other user's `id`.

**Admin:** email + password via Supabase Auth, session kept in cookies
(`@supabase/ssr`) for the Next.js admin dashboard. `profiles.role = 'ADMIN'`
rows are created directly in the database by an existing admin or via the
Supabase dashboard — there is no self-service admin signup.

**SMS provider:** not yet selected. Development uses Supabase's test OTP
numbers. Before launch, a provider that delivers reliably in Ethiopia must be
configured in Supabase Auth settings (see `docs/deployment.md`).

## How the API verifies identity

`src/server/auth.ts::getAuthedUser()`:
1. Reads the `Authorization: Bearer <token>` header.
2. Verifies the token against Supabase Auth using the anon key
   (`asUser.auth.getUser(token)`).
3. Loads `profiles.role` and `profiles.status` using the **service-role**
   client (bypassing RLS, since the caller's own RLS access to `profiles` is
   not yet established at this point).
4. Throws `ForbiddenError` if `status = 'SUSPENDED'`.

Route handlers then call `requireRole(user, ...)` before doing anything
role-specific, and `supabaseAsUser(request)` for the actual read/write so
RLS and `SECURITY DEFINER` functions enforce the rest.

## Session storage (mobile)

`expo-secure-store` backs the Supabase client's auth storage
(`src/lib/supabase.ts`) so the refresh token is encrypted at rest, not kept
in plain `AsyncStorage`.
