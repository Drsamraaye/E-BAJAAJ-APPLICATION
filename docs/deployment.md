# Deployment

## Supabase
1. Create a project; enable PostGIS and pg_cron.
2. `supabase link` then `supabase db push` to apply migrations.
3. Auth -> Phone: configure an SMS provider that works in Ethiopia (unresolved decision). Use test OTP numbers until then.
4. Create the first admin: sign up by email, then insert a `profiles` row with `role = 'ADMIN'`.
5. Storage: private bucket `receipts` (optional, for subscription receipts).

## Web (apps/web)
Deploy to Vercel or similar. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server-only, never `NEXT_PUBLIC_`).

## Mobile (apps/mobile)
Set `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_API_BASE_URL` (the deployed web URL). Build with EAS. Google Play first ($25 one-time), Apple later ($99/year). Drivers need a background-location justification for store review.

## Maps, routing and geocoding
- Android map tiles: create a Google Maps SDK for Android key and set `GOOGLE_MAPS_ANDROID_API_KEY` when building (read by `apps/mobile/app.config.js`). iOS uses Apple Maps with no key.
- Routing: set `OSRM_BASE_URL` on the web server to your own or a paid OSRM-compatible service. The default public demo server is for development only.
- Geocoding: the app uses OpenStreetMap Nominatim, whose policy limits request rates and requires an identifying User-Agent (set `EXPO_PUBLIC_GEOCODER_USER_AGENT` with app name and contact). Replace it with a paid or self-hosted geocoder before launch.

## Before launch checklist
- SMS provider chosen and tested
- Pricing values confirmed (current ones are placeholders)
- Production routing and geocoding providers (see above), and a decision on the map provider
- Rate limiting on API routes
- Push notifications
- App icon and splash assets (`app.json` has no icon yet; add `assets/icon.png` and set `expo.icon`)
