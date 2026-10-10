-- Internal: log a ride transition into the audit trail.
create or replace function public._log_ride_event(p_ride_id uuid, p_actor public.ride_actor, p_actor_id uuid, p_from public.ride_status, p_to public.ride_status, p_reason text default null)
returns void language sql security definer set search_path = public as $$
  insert into public.ride_events (ride_id, actor, actor_id, from_status, to_status, reason)
  values (p_ride_id, p_actor, p_actor_id, p_from, p_to, p_reason);
$$;

-- Create a ride request, lock in a fare quote, and create offers for nearby
-- online drivers (nearest first). Idempotent per (passenger, idempotency_key).
create or replace function public.request_ride(
  p_pickup_lat double precision, p_pickup_lng double precision, p_pickup_address text,
  p_dropoff_lat double precision, p_dropoff_lng double precision, p_dropoff_address text,
  p_distance_m integer, p_duration_s integer, p_idempotency_key uuid
) returns public.rides
language plpgsql security definer set search_path = public as $$
declare
  v_existing   public.rides;
  v_ride       public.rides;
  v_pricing    public.pricing_configs;
  v_fare       integer;
  v_radius_m   integer;
  v_max_cands  integer;
  v_offer_secs integer;
  v_search_secs integer;
  v_pickup     extensions.geography;
begin
  if public.current_role() <> 'PASSENGER' then
    raise exception 'Passenger only' using errcode = '42501';
  end if;

  select * into v_existing from public.rides
   where passenger_id = auth.uid() and idempotency_key = p_idempotency_key;
  if found then
    return v_existing;
  end if;

  select * into v_pricing from public.pricing_configs
   where active_from <= now() order by active_from desc limit 1;

  v_fare := public.calculate_fare_santim(v_pricing, p_distance_m, p_duration_s);
  v_pickup := extensions.ST_SetSRID(extensions.ST_MakePoint(p_pickup_lng, p_pickup_lat), 4326)::extensions.geography;

  select (value #>> '{}')::integer into v_radius_m from public.system_settings where key = 'matching_radius_m';
  select (value #>> '{}')::integer into v_max_cands from public.system_settings where key = 'matching_max_candidates';
  select (value #>> '{}')::integer into v_offer_secs from public.system_settings where key = 'offer_timeout_seconds';
  select (value #>> '{}')::integer into v_search_secs from public.system_settings where key = 'search_timeout_seconds';

  insert into public.rides (
    passenger_id, status, pickup, pickup_address, dropoff, dropoff_address,
    estimated_distance_m, estimated_duration_s, fare_quote_santim, pricing_config_id,
    idempotency_key, search_expires_at
  ) values (
    auth.uid(), 'SEARCHING_FOR_DRIVER',
    v_pickup, p_pickup_address,
    extensions.ST_SetSRID(extensions.ST_MakePoint(p_dropoff_lng, p_dropoff_lat), 4326)::extensions.geography, p_dropoff_address,
    p_distance_m, p_duration_s, v_fare, v_pricing.id, p_idempotency_key, now() + (v_search_secs || ' seconds')::interval
  ) returning * into v_ride;

  perform public._log_ride_event(v_ride.id, 'PASSENGER', auth.uid(), null, 'SEARCHING_FOR_DRIVER');

  -- Offer to the nearest eligible, online, free drivers with a fresh location.
  insert into public.ride_offers (ride_id, driver_id, expires_at)
  select v_ride.id, d.id, now() + (v_offer_secs || ' seconds')::interval
    from public.drivers d
    join public.driver_locations dl on dl.driver_id = d.id
   where d.driver_status = 'ONLINE'
     and d.approval_status = 'APPROVED'
     and dl.updated_at > now() - interval '2 minutes'
     and extensions.ST_DWithin(dl.location, v_pickup, v_radius_m)
     and public.driver_has_active_subscription(d.id)
   order by extensions.ST_Distance(dl.location, v_pickup)
   limit v_max_cands;

  return v_ride;
end $$;
revoke all on function public.request_ride(double precision, double precision, text, double precision, double precision, text, integer, integer, uuid) from public;
grant execute on function public.request_ride(double precision, double precision, text, double precision, double precision, text, integer, integer, uuid) to authenticated;

-- Thin SQL wrapper around the fare formula so it can be reused in request_ride
-- and kept numerically identical to packages/shared/src/fare.ts (see supabase/tests).
create or replace function public.calculate_fare_santim(p_pricing public.pricing_configs, p_distance_m integer, p_duration_s integer)
returns integer language sql immutable as $$
  select greatest(
    (ceil((p_pricing.base_fare_santim
         + (p_distance_m::numeric / 1000) * p_pricing.per_km_santim
         + (p_duration_s::numeric / 60) * p_pricing.per_minute_santim) / 100) * 100)::integer,
    p_pricing.minimum_fare_santim
  );
$$;

-- A driver accepts one of their pending offers. Atomic: only succeeds if the
-- ride is still SEARCHING_FOR_DRIVER and this offer is still PENDING, so two
-- drivers racing on the same ride can never both win.
create or replace function public.accept_ride_offer(p_ride_id uuid)
returns public.rides
language plpgsql security definer set search_path = public as $$
declare v_ride public.rides; v_offer public.ride_offers;
begin
  if public.current_role() <> 'DRIVER' then
    raise exception 'Driver only' using errcode = '42501';
  end if;

  select * into v_offer from public.ride_offers
   where ride_id = p_ride_id and driver_id = auth.uid() and status = 'PENDING' and expires_at > now()
   for update;
  if not found then
    raise exception 'Offer not available' using errcode = 'P0002';
  end if;

  update public.rides set status = 'DRIVER_ACCEPTED', driver_id = auth.uid(), accepted_at = now()
   where id = p_ride_id and status = 'SEARCHING_FOR_DRIVER'
   returning * into v_ride;
  if not found then
    update public.ride_offers set status = 'EXPIRED', responded_at = now() where id = v_offer.id;
    raise exception 'Ride already taken' using errcode = '22000';
  end if;

  update public.ride_offers set status = 'ACCEPTED', responded_at = now() where id = v_offer.id;
  update public.ride_offers set status = 'CANCELLED', responded_at = now()
   where ride_id = p_ride_id and id <> v_offer.id and status = 'PENDING';
  update public.drivers set driver_status = 'BUSY' where id = auth.uid();

  perform public._log_ride_event(v_ride.id, 'DRIVER', auth.uid(), 'SEARCHING_FOR_DRIVER', 'DRIVER_ACCEPTED');
  insert into public.payments (ride_id, amount_santim) values (v_ride.id, v_ride.fare_quote_santim);
  return v_ride;
end $$;
revoke all on function public.accept_ride_offer(uuid) from public;
grant execute on function public.accept_ride_offer(uuid) to authenticated;

-- Generic, guarded transition for the rest of the lifecycle. Mirrors
-- packages/shared/src/ride-state-machine.ts (checked by supabase/tests).
create or replace function public.transition_ride(p_ride_id uuid, p_to public.ride_status, p_reason text default null)
returns public.rides
language plpgsql security definer set search_path = public as $$
declare
  v_ride  public.rides;
  v_role  public.user_role;
  v_actor public.ride_actor;
  v_ok    boolean := false;
begin
  v_role := public.current_role();
  select * into v_ride from public.rides where id = p_ride_id for update;
  if not found then raise exception 'Ride not found' using errcode = 'P0002'; end if;

  if v_role = 'PASSENGER' and v_ride.passenger_id <> auth.uid() then
    raise exception 'Not your ride' using errcode = '42501';
  end if;
  if v_role = 'DRIVER' and v_ride.driver_id <> auth.uid() then
    raise exception 'Not your ride' using errcode = '42501';
  end if;

  v_actor := case v_role when 'PASSENGER' then 'PASSENGER' when 'DRIVER' then 'DRIVER' else 'SYSTEM' end;

  v_ok := case v_ride.status
    when 'DRIVER_ACCEPTED' then p_to = 'DRIVER_ARRIVED' and v_actor = 'DRIVER'
      or p_to in ('CANCELLED_BY_PASSENGER', 'CANCELLED_BY_DRIVER') and v_actor in ('PASSENGER', 'DRIVER')
    when 'DRIVER_ARRIVED' then p_to = 'TRIP_STARTED' and v_actor = 'DRIVER'
      or p_to in ('CANCELLED_BY_PASSENGER', 'CANCELLED_BY_DRIVER') and v_actor in ('PASSENGER', 'DRIVER')
    when 'TRIP_STARTED' then p_to = 'TRIP_COMPLETED' and v_actor = 'DRIVER'
    when 'SEARCHING_FOR_DRIVER' then p_to = 'CANCELLED_BY_PASSENGER' and v_actor = 'PASSENGER'
    else false
  end;
  if not v_ok then
    raise exception 'Invalid transition % -> % by %', v_ride.status, p_to, v_actor using errcode = '22000';
  end if;

  update public.rides set
    status = p_to,
    arrived_at   = case when p_to = 'DRIVER_ARRIVED' then now() else arrived_at end,
    started_at   = case when p_to = 'TRIP_STARTED' then now() else started_at end,
    completed_at = case when p_to = 'TRIP_COMPLETED' then now() else completed_at end,
    final_fare_santim = case when p_to = 'TRIP_COMPLETED' then fare_quote_santim else final_fare_santim end,
    cancelled_at = case when p_to::text like 'CANCELLED%' then now() else cancelled_at end,
    cancelled_by = case when p_to::text like 'CANCELLED%' then v_actor else cancelled_by end,
    cancellation_reason = case when p_to::text like 'CANCELLED%' then p_reason else cancellation_reason end
  where id = p_ride_id
  returning * into v_ride;

  if p_to::text like 'CANCELLED%' or p_to = 'TRIP_COMPLETED' then
    update public.drivers set driver_status = 'ONLINE' where id = v_ride.driver_id and driver_status = 'BUSY';
  end if;
  perform public._log_ride_event(p_ride_id, v_actor, auth.uid(), null, p_to, p_reason);
  return v_ride;
end $$;
revoke all on function public.transition_ride(uuid, public.ride_status, text) from public;
grant execute on function public.transition_ride(uuid, public.ride_status, text) to authenticated;

-- Driver confirms the passenger paid in cash/direct transfer. Informational only.
create or replace function public.confirm_ride_payment(p_ride_id uuid, p_method public.payment_method)
returns public.payments language plpgsql security definer set search_path = public as $$
declare v_ride public.rides; v_payment public.payments;
begin
  select * into v_ride from public.rides where id = p_ride_id;
  if not found or v_ride.driver_id <> auth.uid() then
    raise exception 'Not your ride' using errcode = '42501';
  end if;
  if v_ride.status <> 'TRIP_COMPLETED' then
    raise exception 'Ride not completed yet' using errcode = '22000';
  end if;
  update public.payments set status = 'PAID', method = p_method, confirmed_at = now()
   where ride_id = p_ride_id returning * into v_payment;
  return v_payment;
end $$;
revoke all on function public.confirm_ride_payment(uuid, public.payment_method) from public;
grant execute on function public.confirm_ride_payment(uuid, public.payment_method) to authenticated;

create or replace function public.submit_rating(p_ride_id uuid, p_stars smallint, p_comment text default null)
returns public.ratings language plpgsql security definer set search_path = public as $$
declare v_ride public.rides; v_rating public.ratings;
begin
  select * into v_ride from public.rides where id = p_ride_id;
  if not found or v_ride.passenger_id <> auth.uid() then
    raise exception 'Not your ride' using errcode = '42501';
  end if;
  if v_ride.status <> 'TRIP_COMPLETED' then
    raise exception 'Can only rate a completed ride' using errcode = '22000';
  end if;
  insert into public.ratings (ride_id, passenger_id, driver_id, stars, comment)
  values (p_ride_id, auth.uid(), v_ride.driver_id, p_stars, p_comment)
  returning * into v_rating;
  return v_rating;
exception when unique_violation then
  raise exception 'Ride already rated' using errcode = '23505';
end $$;
revoke all on function public.submit_rating(uuid, smallint, text) from public;
grant execute on function public.submit_rating(uuid, smallint, text) to authenticated;

-- Scheduled maintenance (called by pg_cron, see 20261001000010).
create or replace function public.expire_stale_offers_and_searches()
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.ride_offers set status = 'EXPIRED', responded_at = now()
   where status = 'PENDING' and expires_at <= now();

  update public.rides set status = 'CANCELLED_BY_SYSTEM', cancelled_at = now(), cancelled_by = 'SYSTEM',
         cancellation_reason = 'No driver found in time'
   where status = 'SEARCHING_FOR_DRIVER' and search_expires_at <= now();

  update public.driver_subscriptions set status = 'EXPIRED'
   where status = 'ACTIVE' and ends_at <= now();
end $$;
