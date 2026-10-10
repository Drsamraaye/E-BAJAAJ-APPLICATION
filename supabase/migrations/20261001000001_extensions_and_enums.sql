-- Extensions and enums. Keep enum values in sync with packages/shared/src/enums.ts.
create schema if not exists extensions;
create extension if not exists postgis with schema extensions;

create type public.user_role           as enum ('PASSENGER', 'DRIVER', 'ADMIN');
create type public.account_status      as enum ('ACTIVE', 'SUSPENDED');
create type public.driver_approval     as enum ('PENDING', 'APPROVED', 'REJECTED');
create type public.driver_status       as enum ('OFFLINE', 'ONLINE', 'BUSY', 'SUSPENDED');
create type public.ride_status         as enum (
  'SEARCHING_FOR_DRIVER', 'DRIVER_ACCEPTED', 'DRIVER_ARRIVED', 'TRIP_STARTED',
  'TRIP_COMPLETED', 'CANCELLED_BY_PASSENGER', 'CANCELLED_BY_DRIVER', 'CANCELLED_BY_SYSTEM'
);
create type public.ride_actor          as enum ('PASSENGER', 'DRIVER', 'SYSTEM');
create type public.offer_status        as enum ('PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'CANCELLED');
create type public.payment_status      as enum ('PENDING', 'PAID', 'FAILED', 'CANCELLED', 'REFUNDED');
create type public.payment_method      as enum ('CASH', 'DIRECT_TRANSFER');
create type public.subscription_status as enum (
  'PENDING_VERIFICATION', 'ACTIVE', 'EXPIRED', 'REJECTED', 'CANCELLED'
);
create type public.plan_code           as enum ('DAILY', 'MONTHLY');

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;
