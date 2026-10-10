-- profiles: one row per authenticated user. `role` is written ONLY by server-side
-- functions (register_passenger / register_driver), never from client metadata.
create table public.profiles (
  id                 uuid primary key references auth.users (id) on delete cascade,
  role               public.user_role not null,
  full_name          text not null check (char_length(full_name) between 2 and 80),
  phone              text unique check (phone ~ '^\+[1-9]\d{7,14}$'),
  email              text unique,
  status             public.account_status not null default 'ACTIVE',
  preferred_language text not null default 'en' check (preferred_language in ('en', 'so', 'am')),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint profiles_phone_required check (role = 'ADMIN' or phone is not null)
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.drivers (
  id                 uuid primary key references public.profiles (id) on delete cascade,
  national_id_number text not null unique,
  approval_status    public.driver_approval not null default 'PENDING',
  driver_status      public.driver_status not null default 'OFFLINE',
  rejection_reason   text,
  approved_by        uuid references public.profiles (id) on delete set null,
  approved_at        timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index drivers_status_idx on public.drivers (driver_status);
create index drivers_approval_idx on public.drivers (approval_status);
create trigger drivers_updated_at before update on public.drivers
  for each row execute function public.set_updated_at();

-- "One driver account = one verified vehicle": UNIQUE (driver_id) enforces one vehicle row.
create table public.vehicles (
  id           uuid primary key default gen_random_uuid(),
  driver_id    uuid not null unique references public.drivers (id) on delete cascade,
  plate_number text not null unique,
  model        text,
  color        text,
  is_active    boolean not null default true,
  verified_at  timestamptz,
  verified_by  uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create trigger vehicles_updated_at before update on public.vehicles
  for each row execute function public.set_updated_at();

-- Latest known position only (no history) to limit writes and protect privacy.
create table public.driver_locations (
  driver_id  uuid primary key references public.drivers (id) on delete cascade,
  location   extensions.geography(Point, 4326) not null,
  heading    real check (heading between 0 and 360),
  speed_mps  real check (speed_mps >= 0),
  updated_at timestamptz not null default now()
);
create index driver_locations_gix on public.driver_locations using gist (location);
create index driver_locations_updated_idx on public.driver_locations (updated_at);

create table public.system_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);
insert into public.system_settings (key, value) values
  ('matching_radius_m', '3000'),
  ('matching_max_candidates', '5'),
  ('offer_timeout_seconds', '20'),
  ('search_timeout_seconds', '180'),
  ('location_max_age_seconds', '120');
