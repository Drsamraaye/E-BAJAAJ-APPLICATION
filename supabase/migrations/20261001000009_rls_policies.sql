alter table public.profiles               enable row level security;
alter table public.drivers                enable row level security;
alter table public.vehicles               enable row level security;
alter table public.driver_locations       enable row level security;
alter table public.system_settings        enable row level security;
alter table public.subscription_plans     enable row level security;
alter table public.driver_subscriptions   enable row level security;
alter table public.subscription_payments  enable row level security;
alter table public.pricing_configs        enable row level security;
alter table public.rides                  enable row level security;
alter table public.ride_offers            enable row level security;
alter table public.ride_events            enable row level security;
alter table public.payments               enable row level security;
alter table public.ratings                enable row level security;
alter table public.notifications          enable row level security;
alter table public.push_tokens            enable row level security;
alter table public.complaints             enable row level security;

-- profiles: read own; admin reads all. Role/status are never client-writable
-- (no update policy at all -> changes only via SECURITY DEFINER functions or service role).
create policy profiles_select_own on public.profiles for select
  using (id = auth.uid() or public.current_role() = 'ADMIN');
create policy profiles_update_own_name on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- drivers
create policy drivers_select on public.drivers for select
  using (id = auth.uid() or public.current_role() = 'ADMIN'
         or exists (select 1 from public.rides r where r.driver_id = drivers.id and r.passenger_id = auth.uid()));

-- vehicles
create policy vehicles_select on public.vehicles for select
  using (driver_id = auth.uid() or public.current_role() = 'ADMIN');

-- driver_locations: the driver themself, an admin, or the passenger on an
-- active ride with that driver may read it. No direct client writes (function only).
create policy driver_locations_select on public.driver_locations for select
  using (
    driver_id = auth.uid()
    or public.current_role() = 'ADMIN'
    or exists (
      select 1 from public.rides r
       where r.driver_id = driver_locations.driver_id
         and r.passenger_id = auth.uid()
         and r.status in ('DRIVER_ACCEPTED', 'DRIVER_ARRIVED', 'TRIP_STARTED')
    )
  );

create policy system_settings_select on public.system_settings for select using (true);

create policy subscription_plans_select on public.subscription_plans for select using (true);

create policy driver_subscriptions_select on public.driver_subscriptions for select
  using (driver_id = auth.uid() or public.current_role() = 'ADMIN');

create policy subscription_payments_select on public.subscription_payments for select
  using (driver_id = auth.uid() or public.current_role() = 'ADMIN');

create policy pricing_configs_select on public.pricing_configs for select using (true);

-- rides: passenger and assigned driver can read theirs; admin reads all.
create policy rides_select on public.rides for select
  using (passenger_id = auth.uid() or driver_id = auth.uid() or public.current_role() = 'ADMIN');

-- ride_offers: only the offered driver (and admin) can see an offer.
create policy ride_offers_select on public.ride_offers for select
  using (driver_id = auth.uid() or public.current_role() = 'ADMIN');

create policy ride_events_select on public.ride_events for select
  using (
    public.current_role() = 'ADMIN'
    or exists (select 1 from public.rides r where r.id = ride_events.ride_id
               and (r.passenger_id = auth.uid() or r.driver_id = auth.uid()))
  );

create policy payments_select on public.payments for select
  using (
    public.current_role() = 'ADMIN'
    or exists (select 1 from public.rides r where r.id = payments.ride_id
               and (r.passenger_id = auth.uid() or r.driver_id = auth.uid()))
  );

create policy ratings_select on public.ratings for select
  using (passenger_id = auth.uid() or driver_id = auth.uid() or public.current_role() = 'ADMIN');

create policy notifications_select on public.notifications for select using (user_id = auth.uid());
create policy notifications_update_own on public.notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy push_tokens_all on public.push_tokens for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy complaints_select on public.complaints for select
  using (reporter_id = auth.uid() or public.current_role() = 'ADMIN');
create policy complaints_insert on public.complaints for insert
  with check (reporter_id = auth.uid());
