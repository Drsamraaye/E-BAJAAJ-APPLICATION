# Database

PostgreSQL via Supabase, with PostGIS for location. Migrations live in
`supabase/migrations/`, applied in filename order. Run the test suite with
`supabase/tests/run.sh` (local Postgres) or `supabase test db` once the
project is linked to Supabase CLI.

## Core tables

| Table | Notes |
|---|---|
| `profiles` | One row per `auth.users` row. `role` and `status` are never client-writable — only `register_passenger()`, `register_driver()`, and admin RLS policies touch them. |
| `drivers` | 1:1 with `profiles` where `role = 'DRIVER'`. `approval_status`, `driver_status`. |
| `vehicles` | 1:1 with `drivers` (`UNIQUE(driver_id)`) — "one driver account = one verified vehicle." |
| `driver_locations` | 1 row per driver, latest position only. No history. |
| `rides` | The ride lifecycle. See the state diagram below. |
| `ride_offers` | One row per (ride, candidate driver). `accept_ride_offer()` is the only way one becomes `ACCEPTED`. |
| `ride_events` | Append-only audit trail of every status change, written by `_log_ride_event()`. |
| `payments` | One row per ride, informational (no commission). |
| `ratings` | One row per ride (`UNIQUE(ride_id)`), passenger → driver. |
| `pricing_configs` | Insert-only, versioned by `active_from`. |
| `subscription_plans` / `driver_subscriptions` / `subscription_payments` | Manual subscription verification flow. |
| `system_settings` | Key/value: matching radius, offer timeout, search timeout. |

## Ride status state machine

```
SEARCHING_FOR_DRIVER
   │ DRIVER accepts (accept_ride_offer)
   ▼
DRIVER_ACCEPTED ──► CANCELLED_BY_PASSENGER / CANCELLED_BY_DRIVER
   │ DRIVER marks arrived
   ▼
DRIVER_ARRIVED ──► CANCELLED_BY_PASSENGER / CANCELLED_BY_DRIVER
   │ DRIVER starts trip
   ▼
TRIP_STARTED            (cannot be cancelled once started)
   │ DRIVER completes
   ▼
TRIP_COMPLETED
```
`SEARCHING_FOR_DRIVER` can also become `CANCELLED_BY_SYSTEM` if no driver
accepts before `search_expires_at` (swept by `expire_stale_offers_and_searches()`,
scheduled via `pg_cron`). The same table lives in `packages/shared/src/ride-state-machine.ts` (client side) and in
`transition_ride()` (authoritative, server side). They are kept in sync by hand: there is no automatic comparison yet,
though `supabase/tests/001_ride_lifecycle.sql` exercises the main paths of the SQL side.

## RLS summary

- A user always reads their own `profiles` row; an admin reads all.
- A passenger/driver reads only rides, offers, events, payments and ratings
  they're party to; an admin reads all.
- `driver_locations` is readable by the driver themself, an admin, or a
  passenger currently on an active ride with that driver.
- No table allows direct client writes to anything that affects ride status,
  payment status, or role — those go through `SECURITY DEFINER` functions.
- Admin-only `UPDATE`/`INSERT` policies exist for `drivers`, `vehicles`,
  `pricing_configs`, `subscription_plans`, and `profiles.status`.

## Money

All amounts are stored as integer **santim** (1 ETB = 100 santim) to avoid
floating-point rounding, per `packages/shared/src/money.ts`.

## Client write protection (migration 12)

RLS cannot restrict which *columns* an UPDATE touches, so the original
`profiles` policy would have let any user set their own `role = 'ADMIN'`
(found and fixed during review). Migration 12 revokes INSERT/UPDATE/DELETE on
every protected table from `authenticated`/`anon` and grants UPDATE on only
`profiles(full_name, preferred_language)`. All other writes go through
`SECURITY DEFINER` functions or the service-role API routes. This is covered by
`supabase/tests/002_security.sql`.

## Later migrations

- **13** adds generated `lat`/`lng` columns (`rides.pickup_lat/pickup_lng/dropoff_lat/dropoff_lng`, `driver_locations.lat/lng`)
  so API clients read plain numbers instead of decoding geography values.
- **14** adds `ride_counterpart(ride_id)`: the narrow, access-controlled way a passenger sees the driver's name, phone,
  vehicle and rating (and a driver sees the passenger's name and phone), only while the ride is active or just completed.

The fare formula in SQL (`calculate_fare_santim`) and in TypeScript (`calculateFare`) are checked against the same
cases by `supabase/tests/003_coordinates_and_fare.sql` and `packages/shared/src/fare.test.ts`.
