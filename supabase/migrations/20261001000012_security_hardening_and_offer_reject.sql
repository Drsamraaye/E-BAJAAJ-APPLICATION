-- SECURITY FIX: RLS cannot restrict which COLUMNS an UPDATE touches, so the
-- profiles_update_own_name policy let any user set their own `role`/`status`.
-- Column-level privileges close that hole: clients may only change their
-- display name and language. Role/status change only via SECURITY DEFINER
-- functions or the service role.
revoke update on public.profiles from authenticated, anon;
grant update (full_name, preferred_language) on public.profiles to authenticated;

-- The admin status-change policy is exercised through the service-role client
-- (RLS bypassed), so it is dropped to avoid a second, wider write path.
drop policy if exists profiles_admin_update_status on public.profiles;

-- Same principle for the other admin write policies: admins write through the
-- service-role API routes only, never directly from a client.
drop policy if exists drivers_admin_update on public.drivers;
drop policy if exists vehicles_admin_update on public.vehicles;
drop policy if exists pricing_configs_admin_insert on public.pricing_configs;
drop policy if exists subscription_plans_admin_update on public.subscription_plans;
revoke insert, update, delete on public.drivers, public.vehicles, public.pricing_configs,
  public.subscription_plans, public.rides, public.ride_offers, public.ride_events, public.payments,
  public.ratings, public.driver_locations, public.driver_subscriptions, public.subscription_payments,
  public.system_settings, public.profiles from authenticated, anon;
grant update (full_name, preferred_language) on public.profiles to authenticated;

-- Driver declines an offer.
create or replace function public.reject_ride_offer(p_ride_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if public.current_role() <> 'DRIVER' then
    raise exception 'Driver only' using errcode = '42501';
  end if;
  update public.ride_offers set status = 'REJECTED', responded_at = now()
   where ride_id = p_ride_id and driver_id = auth.uid() and status = 'PENDING';
  if not found then
    raise exception 'Offer not available' using errcode = 'P0002';
  end if;
end $$;
revoke all on function public.reject_ride_offer(uuid) from public;
grant execute on function public.reject_ride_offer(uuid) to authenticated;
