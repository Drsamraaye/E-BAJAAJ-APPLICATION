# Architecture

## Overview

Bajaaj is a monorepo (pnpm workspaces) with three deployables and one shared package:

```
apps/mobile   React Native + Expo + Expo Router — passenger AND driver (role-based)
apps/web      Next.js — admin dashboard + the JSON API both apps call
packages/shared  Zod schemas, ride state machine, fare calculator — single source
                  of truth, imported by both apps
supabase/     Postgres migrations, RLS policies, pgTAP tests
```

## Why one mobile app, not two

The authenticated user's `role` (`PASSENGER` | `DRIVER`) decides which route
group (`(passenger)` or `(driver)`) the root layout sends them to. Shared
code — auth, API client, UI components, location — lives in `src/`, used by
both experiences. See `app/_layout.tsx`.

## Why the database does the enforcing, not the API

Every business rule that matters (who can transition a ride, whether a
driver may go online, fare amounts, idempotency) is implemented as a
Postgres function (`SECURITY DEFINER`), not in TypeScript. Route handlers in
`apps/web` call these functions through a Supabase client scoped to the
caller's own JWT (`supabaseAsUser`), so the same RLS + function checks apply
whether the call comes from the admin dashboard, the mobile app, or `psql`.
This is deliberate redundancy: even if a route handler's role check were
buggy or bypassed, the database would still refuse an unauthorized write.

The only place that uses the service-role key (`supabaseAdmin`, bypasses
RLS) is confirmed admin-only writes — approving drivers, verifying vehicles,
reviewing subscription payments, publishing new pricing — and every one of
those routes still calls `requireRole(user, "ADMIN")` first.

## Request flow

```
Mobile app ──Bearer JWT──► Next.js route handler
                              │
                              ├─ getAuthedUser(): verify JWT against Supabase Auth,
                              │  read role from profiles via service-role client
                              ├─ requireRole(): reject if wrong role
                              └─ supabaseAsUser(): call a Postgres RPC or table
                                 AS the caller — RLS + SECURITY DEFINER apply
```

## Matching

`request_ride()` is a single Postgres function: it locks a fare quote, then
selects the nearest `ONLINE`, `APPROVED` drivers with a fresh location and an
active subscription within `matching_radius_m`, and creates one `ride_offers`
row per candidate. `accept_ride_offer()` is the atomic guard: it only
succeeds if the ride is still `SEARCHING_FOR_DRIVER` and this specific offer
is still `PENDING`, so two drivers racing on the same ride can never both win
(enforced by two `UPDATE ... WHERE status = <expected>` statements inside one
transaction, not by application-level locking).

See `supabase/migrations/20261001000008_ride_functions.sql`.

## Realtime location

`driver_locations` stores only the latest position per driver (no history
table), upserted through `update_driver_location()`. The mobile app throttles
writes to roughly every 7 seconds or 25 meters moved
(`src/features/location/useLocationTracking.ts`). RLS lets a passenger read a
driver's location only while they share an active ride together.

The current mobile build polls `GET /api/rides/:id` every few seconds rather
than subscribing to Postgres Changes — a deliberate MVP simplification that's
easy to swap for Supabase Realtime later (see `docs/development.md`).

## Maps, routing and geocoding

- **Map display:** `apps/mobile/src/components/MapView.tsx` is the only file that imports the map SDK
  (`react-native-maps`: Google tiles on Android via `GOOGLE_MAPS_ANDROID_API_KEY`, Apple Maps on iOS). Screens use it
  through `MapView` and `LocationPicker`, so changing provider means rewriting that one file.
- **Choosing places:** the passenger drops a pin on the map (primary, works where text search is weak) or optionally
  searches by name. Pickup starts at GPS.
- **Geocoding:** `src/lib/nominatim.ts` implements the `GeocodingProvider` interface with OpenStreetMap Nominatim.
  This is for development/MVP only (rate limits and usage policy); replace it before launch.
- **Routing and fare:** distance and duration are computed on the server (`apps/web/src/server/routing.ts`, an
  OSRM-compatible service, falling back to a straight-line estimate that the API labels `routeSource: "estimate"`).
  The client never supplies distance. `POST /api/rides/estimate` shows the fare preview; `request_ride()` locks the
  binding fare.
- **Navigation for drivers:** the driver's "Navigate" button opens the phone's maps app with the destination.

## Pricing & payments

`pricing_configs` is insert-only and versioned; a ride stores the
`pricing_config_id` it was quoted against, so changing prices never changes
the fare on a ride already in progress. There is **no ride commission** in
the MVP — the passenger pays the driver directly, and `payments` is
informational, confirmed by the driver after trip completion. The platform's
revenue comes from `driver_subscriptions`, manually verified by an admin
against a submitted transaction reference. See `docs/payments.md`.
