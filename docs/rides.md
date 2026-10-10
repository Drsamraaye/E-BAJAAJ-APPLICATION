# Rides

## Flow

1. Passenger confirms pickup + destination -> `POST /api/rides`.
2. `request_ride()` locks a fare quote (`calculate_fare_santim`), creates the ride in `SEARCHING_FOR_DRIVER`, and creates `ride_offers` for the nearest eligible drivers.
3. A driver accepts -> `accept_ride_offer()` (atomic). Other offers become `CANCELLED`. Driver becomes `BUSY`.
4. Driver: arrived -> start -> complete, each through `transition_ride()`.
5. Driver confirms payment (cash/direct transfer). Passenger rates once.

## Eligibility for an offer

Driver is `ONLINE`, `APPROVED`, has a location newer than 2 minutes, is within `matching_radius_m`, and has an active subscription. Up to `matching_max_candidates` nearest drivers get an offer.

## Timeouts

`expire_stale_offers_and_searches()` (pg_cron, every minute): expires offers past `expires_at`, cancels rides still searching past `search_expires_at` as `CANCELLED_BY_SYSTEM`, and expires ended subscriptions.

## Known MVP limitations

- Offers are sent to all candidates at once (first to accept wins), not one at a time.
- No re-matching after offers expire; the passenger must request again.
- Distance/duration come from an OSRM-compatible routing service; if it is unreachable the server uses a straight-line estimate (x1.3 detour factor, 20 km/h) and the app tells the passenger the distance is approximate.
- A `CANCELLED_BY_DRIVER` ride is not automatically re-offered.
