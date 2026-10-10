create table public.subscription_plans (
  id            uuid primary key default gen_random_uuid(),
  code          public.plan_code not null unique,
  name          text not null,
  price_santim  integer not null check (price_santim > 0),
  duration_days integer not null check (duration_days > 0),
  is_active     boolean not null default true,
  updated_at    timestamptz not null default now()
);
insert into public.subscription_plans (code, name, price_santim, duration_days) values
  ('DAILY',   'Daily plan',   10000, 1),      -- 100 ETB
  ('MONTHLY', 'Monthly plan', 300000, 30);    -- 3,000 ETB

create table public.driver_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  driver_id  uuid not null references public.drivers (id) on delete cascade,
  plan_id    uuid not null references public.subscription_plans (id),
  status     public.subscription_status not null default 'PENDING_VERIFICATION',
  starts_at  timestamptz,
  ends_at    timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subscription_window_when_active check (
    status <> 'ACTIVE' or (starts_at is not null and ends_at is not null and ends_at > starts_at)
  )
);
create index driver_subscriptions_driver_idx on public.driver_subscriptions (driver_id, status, ends_at);
create index driver_subscriptions_expiry_idx on public.driver_subscriptions (ends_at) where status = 'ACTIVE';
-- At most one purchase awaiting verification per driver.
create unique index driver_subscriptions_one_pending
  on public.driver_subscriptions (driver_id) where status = 'PENDING_VERIFICATION';
create trigger driver_subscriptions_updated_at before update on public.driver_subscriptions
  for each row execute function public.set_updated_at();

create table public.subscription_payments (
  id               uuid primary key default gen_random_uuid(),
  subscription_id  uuid not null unique references public.driver_subscriptions (id) on delete cascade,
  driver_id        uuid not null references public.drivers (id) on delete cascade,
  amount_santim    integer not null check (amount_santim > 0),
  reference_number text not null check (char_length(reference_number) between 4 and 60),
  receipt_path     text,
  verified_by      uuid references public.profiles (id) on delete set null,
  verified_at      timestamptz,
  rejection_reason text,
  created_at       timestamptz not null default now()
);
-- A transaction reference can be used only once, case-insensitively.
create unique index subscription_payments_reference_uq
  on public.subscription_payments (upper(reference_number));
create index subscription_payments_driver_idx on public.subscription_payments (driver_id, created_at desc);
