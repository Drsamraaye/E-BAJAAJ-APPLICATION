-- Verifies (1) generated lat/lng columns match the points that were stored and
-- (2) the SQL fare formula gives the same results as packages/shared/src/fare.ts
-- (same inputs and expected values as fare.test.ts), so server and client agree.
begin;
select plan(7);

insert into auth.users (id) values
  ('11111111-1111-1111-1111-111111111111'),
  ('22222222-2222-2222-2222-222222222222');
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select public.register_passenger('Fatima Ali', '+251911111111');
select public.request_ride(9.0301, 42.0001, 'A', 9.0450, 42.0450, 'B', 3300, 600, gen_random_uuid());

select is((select round(pickup_lat::numeric, 4) from public.rides limit 1), 9.0301::numeric, 'pickup_lat matches the requested latitude');
select is((select round(pickup_lng::numeric, 4) from public.rides limit 1), 42.0001::numeric, 'pickup_lng matches the requested longitude');
select is((select round(dropoff_lat::numeric, 4) from public.rides limit 1), 9.0450::numeric, 'dropoff_lat matches');

-- Pricing used by fare.test.ts: base 20 ETB, 10 ETB/km, minimum 30 ETB (time rate 0, or 1 ETB/min in the last case).
-- Row column order: id, base, per_km, per_minute, minimum, cancellation_fee, active_from, created_by, created_at.
select is(public.calculate_fare_santim(row(gen_random_uuid(), 2000, 1000, 0, 3000, 1000, now(), null, now())::public.pricing_configs, 200, 60), 3000,
  'short trip hits the minimum fare (same as TS test)');
select is(public.calculate_fare_santim(row(gen_random_uuid(), 2000, 1000, 0, 3000, 1000, now(), null, now())::public.pricing_configs, 3300, 0), 5300,
  '3.3 km -> 53 ETB (same as TS test)');
select is(public.calculate_fare_santim(row(gen_random_uuid(), 2000, 1000, 0, 3000, 1000, now(), null, now())::public.pricing_configs, 3310, 0), 5400,
  '3.31 km rounds UP to 54 ETB (same as TS test)');
select is(public.calculate_fare_santim(row(gen_random_uuid(), 2000, 1000, 100, 3000, 1000, now(), null, now())::public.pricing_configs, 0, 600), 3000,
  'time rate adds 1 ETB/min (same as TS test)');

select * from finish();
rollback;
