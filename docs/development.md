# Development

## Setup
```
pnpm install
cp .env.example .env   # fill in values
pnpm typecheck && pnpm test
pnpm db:test           # needs local Postgres with PostGIS + pgTAP
cd apps/web && pnpm dev
cd apps/mobile && pnpm start
```

## Conventions
- Business rules live in Postgres functions; route handlers stay thin.
- Shared logic (state machine, fare, schemas) lives in `packages/shared`.
- Money is integer santim.
- Keep `packages/shared/src/enums.ts` and the SQL enums in sync.

## Status

Verified by automated checks: 16 unit tests (shared), 5 (web routing), 7 (mobile geocoder), 36 database tests (ride/subscription lifecycle, security, coordinates + fare parity, ride counterpart); type-check and lint clean for shared, web and mobile; successful `next build`.

Complete screens/routes: passenger auth, ride request with map pickup/destination pickers, search and fare preview, searching, driver tracking on a live map with driver details, active trip, completion and rating; driver online toggle, offers (accept/decline), active ride with map, passenger details and navigation, earnings, history, subscription purchase, settings (language); admin dashboard/drivers/subscriptions/rides.

Known gaps (not implemented yet):
- The mobile app has never been run on a device or emulator, so the map screens are unverified visually and on real GPS.
- API routes have not been exercised against a live Supabase project, and routing/geocoding were only tested with mocked network calls (the sandbox cannot reach those services).
- Ride status and driver location use polling instead of Supabase Realtime.
- Geocoding (Nominatim) and routing (OSRM demo) are development-grade providers; map provider choice is still open.
- No push notifications, receipt upload, rate limiting, reports page, complaints UI, i18n translations, app icon/splash, or CI.
- Offers go to all nearby drivers at once; no automatic re-matching after expiry.
- Pricing values are placeholders; the SMS provider for Ethiopia is not chosen.
