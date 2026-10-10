# API

Base: `apps/web`, Next.js route handlers under `src/app/api/`. Every request
must carry `Authorization: Bearer <supabase access token>`; `getAuthedUser()`
verifies it and loads the caller's role from `profiles` server-side (the
client's claimed role is never trusted).

## Rides

| Method & path | Role | Notes |
|---|---|---|
| `POST /api/rides` | Passenger | Body: `{ pickup, dropoff, pickupAddress?, dropoffAddress?, idempotencyKey }`. Returns the same ride if `idempotencyKey` repeats. |
| `POST /api/rides/estimate` | Passenger | Body: `{ pickup, dropoff }`. Returns `{ fareSantim, distanceMeters, durationSeconds, routeSource }` (`routeSource` is `road` or `estimate`). Preview only; the binding fare is locked when the ride is created. |
| `GET /api/rides` | Passenger/Driver | Own rides, newest first. |
| `GET /api/rides/:id` | Passenger/Driver/Admin | RLS scopes visibility. |
| `GET /api/rides/:id/counterpart` | Passenger/Driver | The other person on the ride (driver details for a passenger, name/phone of the passenger for a driver). 403 for strangers, 404 while still searching. |
| `POST /api/rides/:id/accept` | Driver | Accepts a pending offer; fails with 409-ish if another driver already won. |
| `POST /api/rides/:id/reject` | Driver | Declines the driver's pending offer for this ride. |
| `POST /api/rides/:id/arrived` | Driver | → `DRIVER_ARRIVED` |
| `POST /api/rides/:id/start` | Driver | → `TRIP_STARTED` |
| `POST /api/rides/:id/complete` | Driver | → `TRIP_COMPLETED` |
| `POST /api/rides/:id/cancel` | Passenger/Driver | Body: `{ reason? }`. Rejected once the trip has started. |
| `POST /api/rides/:id/payment` | Driver | Body: `{ method: "CASH" \| "DIRECT_TRANSFER" }`. Confirms the passenger paid; informational only. |
| `POST /api/rides/:id/rating` | Passenger | Body: `{ stars, comment? }`. Once per ride. |

## Drivers

| Method & path | Role | Notes |
|---|---|---|
| `POST /api/drivers/status` | Driver | Body: `{ status: "ONLINE" \| "OFFLINE" }`. Fails with the specific blocking reason (not approved / vehicle not verified / subscription inactive). |
| `POST /api/drivers/location` | Driver | Body: `{ lat, lng, heading?, speedMps? }`. Upserts last-known position. |
| `GET /api/drivers/subscription` | Driver | Own subscription history. |
| `POST /api/drivers/subscription` | Driver | Body: `{ planCode, referenceNumber, receiptPath? }`. Submits for admin review. |
| `GET /api/drivers/offers` | Driver | This driver's pending, unexpired ride offers with ride details. |
| `GET /api/drivers/nearby?lat=&lng=&radius_m=` | Admin | Ops visibility, not used by matching. |

## Admin

| Method & path | Notes |
|---|---|
| `GET /api/admin/dashboard` | Headline counters for the dashboard home page. |
| `GET /api/admin/drivers?status=` | List drivers for review. |
| `POST /api/admin/drivers/:id/approve` | Approves driver + verifies their vehicle. |
| `POST /api/admin/drivers/:id/reject` | Body: `{ reason }`. |
| `GET /api/admin/subscriptions?status=` | Payment review queue (default `PENDING_VERIFICATION`). |
| `POST /api/admin/subscriptions/:id/approve` | `:id` is a `subscription_payments.id`. |
| `POST /api/admin/subscriptions/:id/reject` | Body: `{ reason }`. |
| `GET /api/admin/rides?status=&limit=` | Ride monitoring/search. |
| `GET /api/admin/pricing` / `POST /api/admin/pricing` | Read/publish pricing config (insert-only, versioned). |

## Error shape

```json
{ "error": "human-readable message", "issues": { ... Zod flatten(), only on 400 } }
```
Raw database errors are never returned; `src/server/api-response.ts` maps
known Postgres error codes (`P0002` → 404, `42501` → 403, `23505` → 409) and
logs anything unexpected server-side as a generic 500.
