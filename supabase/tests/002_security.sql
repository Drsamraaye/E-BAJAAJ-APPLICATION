-- Verifies clients (role `authenticated`) cannot escalate privileges or write
-- to protected tables directly. Mirrors Supabase, where `authenticated` holds
-- full DML on public tables by default (simulated in run.sh).
begin;
select plan(7);

insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select public.register_passenger('Fatima Ali', '+251911111111');

set local role authenticated;

select throws_ok($$update public.profiles set role = 'ADMIN' where id = auth.uid()$$, '42501',
  null, 'user cannot change their own role');
select throws_ok($$update public.profiles set status = 'ACTIVE' where id = auth.uid()$$, '42501',
  null, 'user cannot change their own account status');
select lives_ok($$update public.profiles set full_name = 'Fatima A.', preferred_language = 'so' where id = auth.uid()$$,
  'user can change their display name and language');
select throws_ok($$insert into public.rides (passenger_id) values (auth.uid())$$, '42501',
  null, 'user cannot insert rides directly');
select throws_ok($$update public.drivers set approval_status = 'APPROVED'$$, '42501',
  null, 'user cannot approve drivers directly');
select throws_ok($$update public.payments set status = 'PAID'$$, '42501',
  null, 'user cannot mark payments as paid directly');
select throws_ok($$select public.reject_ride_offer(gen_random_uuid())$$, '42501',
  'Driver only', 'a passenger cannot reject driver offers');

select * from finish();
rollback;
