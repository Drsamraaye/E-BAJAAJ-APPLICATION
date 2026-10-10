-- Verifies ride_counterpart(): each party sees the other's details; strangers and early-state rides are refused.
begin;
select plan(7);

insert into auth.users (id) values
  ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222'), ('44444444-4444-4444-4444-444444444444');
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select public.register_passenger('Fatima Ali', '+251911111111');
select set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', false);
select public.register_passenger('Stranger', '+251944444444');
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select public.register_driver('Abdi Hassan', '+251922222222', 'NID12345', 'so 12345', 'Bajaj RE', 'Blue');
update public.drivers set approval_status = 'APPROVED', driver_status = 'ONLINE' where id = '22222222-2222-2222-2222-222222222222';
select public.update_driver_location(9.03, 42.0, null, null);
-- Create the ride as the passenger. The driver has no subscription in this fixture, so matching creates no offer;
-- the offer is inserted by hand below, then accepted as the driver.
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select public.request_ride(9.0301, 42.0001, 'A', 9.0450, 42.0450, 'B', 3300, 600, gen_random_uuid());

select throws_ok(
  format('select * from public.ride_counterpart(%L)', (select id from public.rides limit 1)),
  'P0002', null, 'no counterpart while the ride is still searching');

insert into public.ride_offers (ride_id, driver_id, expires_at)
  values ((select id from public.rides limit 1), '22222222-2222-2222-2222-222222222222', now() + interval '1 minute')
  on conflict do nothing;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select public.accept_ride_offer((select id from public.rides limit 1));

select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select is((select full_name from public.ride_counterpart((select id from public.rides limit 1))), 'Abdi Hassan',
  'passenger sees the driver name');
select is((select plate_number from public.ride_counterpart((select id from public.rides limit 1))), 'SO 12345',
  'passenger sees the driver plate number');

select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select is((select full_name from public.ride_counterpart((select id from public.rides limit 1))), 'Fatima Ali',
  'driver sees the passenger name');
select is((select plate_number from public.ride_counterpart((select id from public.rides limit 1))), null,
  'driver does not receive vehicle fields for the passenger');

select set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', false);
select throws_ok(
  format('select * from public.ride_counterpart(%L)', (select id from public.rides limit 1)),
  '42501', null, 'a stranger cannot read the ride counterpart');

select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select is((select rating_count from public.ride_counterpart((select id from public.rides limit 1))), 0,
  'a driver with no ratings reports a count of 0');

select * from finish();
rollback;
