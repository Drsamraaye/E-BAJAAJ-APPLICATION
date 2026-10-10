-- Versioned pricing. The current config is the newest row with active_from <= now().
-- No commission: drivers keep the whole fare (see docs/payments.md).
create table public.pricing_configs (
  id                      uuid primary key default gen_random_uuid(),
  base_fare_santim        integer not null check (base_fare_santim >= 0),
  per_km_santim           integer not null check (per_km_santim >= 0),
  per_minute_santim       integer not null default 0 check (per_minute_santim >= 0),
  minimum_fare_santim     integer not null check (minimum_fare_santim >= 0),
  cancellation_fee_santim integer not null default 0 check (cancellation_fee_santim >= 0),
  active_from             timestamptz not null default now(),
  created_by              uuid references public.profiles (id) on delete set null,
  created_at              timestamptz not null default now()
);
create index pricing_configs_active_from_idx on public.pricing_configs (active_from desc);
-- PLACEHOLDER starting values (20 ETB base, 10 ETB/km, 30 ETB minimum). Confirm with the business before launch.
insert into public.pricing_configs (base_fare_santim, per_km_santim, minimum_fare_santim)
values (2000, 1000, 3000);

create table public.rides (
  id                      uuid primary key default gen_random_uuid(),
  passenger_id            uuid not null references public.profiles (id),
  driver_id               uuid references public.drivers (id),
  status                  public.ride_status not null default 'SEARCHING_FOR_DRIVER',
  pickup                  extensions.geography(Point, 4326) not null,
  pickup_address          text,
  dropoff                 extensions.geography(Point, 4326) not null,
  dropoff_address         text,
  estimated_distance_m    integer not null check (estimated_distance_m >= 0),
  estimated_duration_s    integer not null check (estimated_duration_s >= 0),
  fare_quote_santim       integer not null check (fare_quote_santim >= 0),
  final_fare_santim       integer check (final_fare_santim >= 0),
  pricing_config_id       uuid not null references public.pricing_configs (id),
  idempotency_key         uuid not null,
  search_expires_at       timestamptz not null,
  accepted_at             timestamptz,
  arrived_at              timestamptz,
  started_at              timestamptz,
  completed_at            timestamptz,
  cancelled_at            timestamptz,
  cancelled_by            public.ride_actor,
  cancellation_reason     text,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  constraint rides_idempotency_uq unique (passenger_id, idempotency_key),
  constraint rides_driver_required check (
    status in ('SEARCHING_FOR_DRIVER', 'CANCELLED_BY_PASSENGER', 'CANCELLED_BY_SYSTEM')
    or driver_id is not null
  )
);
create index rides_passenger_idx on public.rides (passenger_id, created_at desc);
create index rides_driver_idx    on public.rides (driver_id, created_at desc);
create index rides_status_idx    on public.rides (status);
create index rides_search_expiry_idx on public.rides (search_expires_at)
  where status = 'SEARCHING_FOR_DRIVER';
-- One active ride per passenger and per driver, enforced by the database.
create unique index rides_one_active_per_passenger on public.rides (passenger_id)
  where status in ('SEARCHING_FOR_DRIVER', 'DRIVER_ACCEPTED', 'DRIVER_ARRIVED', 'TRIP_STARTED');
create unique index rides_one_active_per_driver on public.rides (driver_id)
  where driver_id is not null and status in ('DRIVER_ACCEPTED', 'DRIVER_ARRIVED', 'TRIP_STARTED');
create trigger rides_updated_at before update on public.rides
  for each row execute function public.set_updated_at();

create table public.ride_offers (
  id           uuid primary key default gen_random_uuid(),
  ride_id      uuid not null references public.rides (id) on delete cascade,
  driver_id    uuid not null references public.drivers (id) on delete cascade,
  status       public.offer_status not null default 'PENDING',
  offered_at   timestamptz not null default now(),
  expires_at   timestamptz not null,
  responded_at timestamptz,
  constraint ride_offers_unique unique (ride_id, driver_id)
);
create index ride_offers_driver_idx on public.ride_offers (driver_id, status);
create index ride_offers_expiry_idx on public.ride_offers (expires_at) where status = 'PENDING';

-- Append-only audit trail of every ride transition.
create table public.ride_events (
  id          bigint generated always as identity primary key,
  ride_id     uuid not null references public.rides (id) on delete cascade,
  actor       public.ride_actor not null,
  actor_id    uuid,
  from_status public.ride_status,
  to_status   public.ride_status not null,
  reason      text,
  created_at  timestamptz not null default now()
);
create index ride_events_ride_idx on public.ride_events (ride_id, id);

-- Ride payments are INFORMATIONAL in the MVP: the passenger pays the driver directly
-- and the driver confirms. The platform earns nothing from a ride payment.
create table public.payments (
  id            uuid primary key default gen_random_uuid(),
  ride_id       uuid not null unique references public.rides (id) on delete cascade,
  method        public.payment_method not null default 'CASH',
  status        public.payment_status not null default 'PENDING',
  amount_santim integer not null check (amount_santim >= 0),
  confirmed_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

create table public.ratings (
  id           uuid primary key default gen_random_uuid(),
  ride_id      uuid not null unique references public.rides (id) on delete cascade,
  passenger_id uuid not null references public.profiles (id),
  driver_id    uuid not null references public.drivers (id),
  stars        smallint not null check (stars between 1 and 5),
  comment      text check (char_length(comment) <= 500),
  created_at   timestamptz not null default now()
);
create index ratings_driver_idx on public.ratings (driver_id, created_at desc);
