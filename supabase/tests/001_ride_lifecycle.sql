-- pgTAP suite for the core ride lifecycle. Run with: supabase/tests/run.sh
-- (locally) or `supabase test db` once linked to a Supabase project.
begin;
select plan(15);

insert into auth.users (id) values
  ('11111111-1111-1111-1111-111111111111'),
  ('22222222-2222-2222-2222-222222222222'),
  ('33333333-3333-3333-3333-333333333333');

select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select public.register_passenger('Fatima Ali', '+251911111111');

select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select public.register_driver('Abdi Hassan', '+251922222222', 'NID12345', 'so 12345', 'Bajaj RE', 'Blue');

insert into public.profiles (id, role, full_name, email) values
  ('33333333-3333-3333-3333-333333333333', 'ADMIN', 'Admin User', 'admin@bajaaj.test');

select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select throws_ok(
  $$select public.set_driver_status('ONLINE')$$,
  'Driver not approved',
  'driver cannot go online before admin approval'
);

select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
update public.drivers set approval_status = 'APPROVED', approved_by = auth.uid(), approved_at = now()
  where id = '22222222-2222-2222-2222-222222222222';
update public.vehicles set verified_at = now(), verified_by = auth.uid()
  where driver_id = '22222222-2222-2222-2222-222222222222';

select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select throws_ok(
  $$select public.set_driver_status('ONLINE')$$,
  'Subscription not active',
  'driver cannot go online without an active subscription'
);

select public.submit_subscription_payment('DAILY', 'TXN-REF-0001', null);
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
select public.approve_subscription_payment(
  (select id from public.subscription_payments where reference_number = 'TXN-REF-0001')
);

select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select lives_ok(
  $$select public.set_driver_status('ONLINE')$$,
  'driver can go online once approved + verified vehicle + active subscription'
);
select public.update_driver_location(9.03, 42.0, 90, 5);

select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select public.request_ride(9.0301, 42.0001, 'Pickup A', 9.0450, 42.0450, 'Dropoff B',
  3300, 600, gen_random_uuid());
select is((select count(*)::int from public.rides), 1, 'exactly one ride was created');
select is((select count(*)::int from public.ride_offers), 1, 'the nearby online driver received one offer');

select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select lives_ok(
  format('select public.accept_ride_offer(%L)', (select ride_id from public.ride_offers limit 1)),
  'driver can accept a pending offer'
);
select is((select status::text from public.rides limit 1), 'DRIVER_ACCEPTED', 'ride moves to DRIVER_ACCEPTED');
select is((select driver_status::text from public.drivers where id = '22222222-2222-2222-2222-222222222222'),
  'BUSY', 'driver becomes BUSY after accepting');

select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select throws_like(
  format('select public.transition_ride(%L, %L)', (select id from public.rides limit 1), 'DRIVER_ARRIVED'),
  'Invalid transition%',
  'passenger cannot mark the ride as DRIVER_ARRIVED'
);

select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select public.transition_ride((select id from public.rides limit 1), 'DRIVER_ARRIVED');
select public.transition_ride((select id from public.rides limit 1), 'TRIP_STARTED');
select throws_like(
  format('select public.transition_ride(%L, %L)', (select id from public.rides limit 1), 'CANCELLED_BY_DRIVER'),
  'Invalid transition%',
  'a trip in progress cannot be cancelled'
);

select public.transition_ride((select id from public.rides limit 1), 'TRIP_COMPLETED');
select is((select status::text from public.rides limit 1), 'TRIP_COMPLETED', 'ride reaches TRIP_COMPLETED');
select is((select driver_status::text from public.drivers where id = '22222222-2222-2222-2222-222222222222'),
  'ONLINE', 'driver returns to ONLINE after completion');

select lives_ok(
  format('select public.confirm_ride_payment(%L, %L)', (select id from public.rides limit 1), 'CASH'),
  'driver can confirm cash payment on a completed ride'
);

select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select lives_ok(
  format('select public.submit_rating(%L, 5::smallint, %L)', (select id from public.rides limit 1), 'Great driver'),
  'passenger can rate a completed ride once'
);
select throws_like(
  format('select public.submit_rating(%L, 4::smallint, null)', (select id from public.rides limit 1)),
  '%already rated%',
  'passenger cannot rate the same ride twice'
);

select * from finish();
rollback;
