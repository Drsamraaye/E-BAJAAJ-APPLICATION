-- Returns true if the driver currently has an ACTIVE, non-expired subscription.
-- Also lazily flips any stale ACTIVE row to EXPIRED so status is always correct
-- even before the pg_cron sweep runs (belt and suspenders).
create or replace function public.driver_has_active_subscription(p_driver_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_active boolean;
begin
  update public.driver_subscriptions
     set status = 'EXPIRED'
   where driver_id = p_driver_id and status = 'ACTIVE' and ends_at <= now();

  select exists (
    select 1 from public.driver_subscriptions
     where driver_id = p_driver_id and status = 'ACTIVE' and ends_at > now()
  ) into v_active;
  return v_active;
end $$;

-- Driver submits a subscription purchase for admin review.
create or replace function public.submit_subscription_payment(
  p_plan_code public.plan_code, p_reference_number text, p_receipt_path text default null
) returns public.driver_subscriptions
language plpgsql security definer set search_path = public as $$
declare
  v_plan   public.subscription_plans;
  v_sub    public.driver_subscriptions;
begin
  if public.current_role() <> 'DRIVER' then
    raise exception 'Only drivers can purchase a subscription' using errcode = '42501';
  end if;

  select * into v_plan from public.subscription_plans
   where code = p_plan_code and is_active = true;
  if not found then
    raise exception 'Unknown or inactive plan' using errcode = 'P0002';
  end if;

  insert into public.driver_subscriptions (driver_id, plan_id, status)
  values (auth.uid(), v_plan.id, 'PENDING_VERIFICATION')
  returning * into v_sub;

  insert into public.subscription_payments
    (subscription_id, driver_id, amount_santim, reference_number, receipt_path)
  values (v_sub.id, auth.uid(), v_plan.price_santim, p_reference_number, p_receipt_path);

  return v_sub;
end $$;
revoke all on function public.submit_subscription_payment(public.plan_code, text, text) from public;
grant execute on function public.submit_subscription_payment(public.plan_code, text, text) to authenticated;

-- Admin approves a pending subscription payment -> subscription becomes ACTIVE.
-- If the driver already has an active subscription, the new one is queued to start
-- when the current one ends, instead of overlapping.
create or replace function public.approve_subscription_payment(p_payment_id uuid)
returns public.driver_subscriptions
language plpgsql security definer set search_path = public as $$
declare
  v_payment public.subscription_payments;
  v_sub     public.driver_subscriptions;
  v_plan    public.subscription_plans;
  v_start   timestamptz;
begin
  if public.current_role() <> 'ADMIN' then
    raise exception 'Admin only' using errcode = '42501';
  end if;

  select * into v_payment from public.subscription_payments where id = p_payment_id for update;
  if not found then raise exception 'Payment not found' using errcode = 'P0002'; end if;

  select * into v_sub from public.driver_subscriptions where id = v_payment.subscription_id for update;
  if v_sub.status <> 'PENDING_VERIFICATION' then
    raise exception 'Payment already % ', v_sub.status using errcode = '22000';
  end if;
  select * into v_plan from public.subscription_plans where id = v_sub.plan_id;

  select coalesce(max(ends_at), now()) into v_start
    from public.driver_subscriptions
   where driver_id = v_sub.driver_id and status = 'ACTIVE' and ends_at > now();

  update public.driver_subscriptions
     set status = 'ACTIVE', starts_at = v_start, ends_at = v_start + (v_plan.duration_days || ' days')::interval
   where id = v_sub.id
   returning * into v_sub;

  update public.subscription_payments
     set verified_by = auth.uid(), verified_at = now()
   where id = p_payment_id;

  return v_sub;
end $$;
revoke all on function public.approve_subscription_payment(uuid) from public;
grant execute on function public.approve_subscription_payment(uuid) to authenticated;

create or replace function public.reject_subscription_payment(p_payment_id uuid, p_reason text)
returns public.driver_subscriptions
language plpgsql security definer set search_path = public as $$
declare v_payment public.subscription_payments; v_sub public.driver_subscriptions;
begin
  if public.current_role() <> 'ADMIN' then
    raise exception 'Admin only' using errcode = '42501';
  end if;
  select * into v_payment from public.subscription_payments where id = p_payment_id for update;
  if not found then raise exception 'Payment not found' using errcode = 'P0002'; end if;

  update public.driver_subscriptions set status = 'REJECTED' where id = v_payment.subscription_id
    returning * into v_sub;
  update public.subscription_payments
     set verified_by = auth.uid(), verified_at = now(), rejection_reason = p_reason
   where id = p_payment_id;
  return v_sub;
end $$;
revoke all on function public.reject_subscription_payment(uuid, text) from public;
grant execute on function public.reject_subscription_payment(uuid, text) to authenticated;

-- Driver toggles online/offline. Going ONLINE is blocked server-side unless
-- approved + verified vehicle + active subscription (mirrors packages/shared/subscription.ts).
create or replace function public.set_driver_status(p_status public.driver_status)
returns public.drivers
language plpgsql security definer set search_path = public as $$
declare v_driver public.drivers; v_vehicle_ok boolean;
begin
  if public.current_role() <> 'DRIVER' then
    raise exception 'Driver only' using errcode = '42501';
  end if;
  select * into v_driver from public.drivers where id = auth.uid() for update;

  if p_status = 'ONLINE' then
    if v_driver.approval_status <> 'APPROVED' then
      raise exception 'Driver not approved' using errcode = '42501';
    end if;
    select exists(select 1 from public.vehicles where driver_id = auth.uid() and is_active and verified_at is not null)
      into v_vehicle_ok;
    if not v_vehicle_ok then
      raise exception 'Vehicle not verified' using errcode = '42501';
    end if;
    if not public.driver_has_active_subscription(auth.uid()) then
      raise exception 'Subscription not active' using errcode = '42501';
    end if;
  end if;

  if p_status not in ('OFFLINE', 'ONLINE') then
    raise exception 'Driver may only set OFFLINE or ONLINE directly' using errcode = '42501';
  end if;
  if v_driver.driver_status = 'BUSY' and p_status = 'ONLINE' then
    raise exception 'Cannot go online while on an active ride' using errcode = '22000';
  end if;

  update public.drivers set driver_status = p_status where id = auth.uid() returning * into v_driver;
  return v_driver;
end $$;
revoke all on function public.set_driver_status(public.driver_status) from public;
grant execute on function public.set_driver_status(public.driver_status) to authenticated;

-- Driver pushes a location update. Server writes last-known-position only (no history).
create or replace function public.update_driver_location(p_lat double precision, p_lng double precision, p_heading real default null, p_speed_mps real default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if public.current_role() <> 'DRIVER' then
    raise exception 'Driver only' using errcode = '42501';
  end if;
  insert into public.driver_locations (driver_id, location, heading, speed_mps, updated_at)
  values (auth.uid(), extensions.ST_SetSRID(extensions.ST_MakePoint(p_lng, p_lat), 4326)::extensions.geography, p_heading, p_speed_mps, now())
  on conflict (driver_id) do update
    set location = excluded.location, heading = excluded.heading, speed_mps = excluded.speed_mps, updated_at = now();
end $$;
revoke all on function public.update_driver_location(double precision, double precision, real, real) from public;
grant execute on function public.update_driver_location(double precision, double precision, real, real) to authenticated;
