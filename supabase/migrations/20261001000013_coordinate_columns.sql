-- Migration 13: plain latitude/longitude columns derived from the geography points.
-- API clients (mobile map, driver navigation) cannot easily decode geography values,
-- so these generated columns expose the same coordinates as ordinary numbers.
-- They are computed by Postgres from the source column, so they can never drift out of sync.
alter table public.rides
  add column pickup_lat  double precision generated always as (extensions.ST_Y(pickup::extensions.geometry))  stored,
  add column pickup_lng  double precision generated always as (extensions.ST_X(pickup::extensions.geometry))  stored,
  add column dropoff_lat double precision generated always as (extensions.ST_Y(dropoff::extensions.geometry)) stored,
  add column dropoff_lng double precision generated always as (extensions.ST_X(dropoff::extensions.geometry)) stored;

alter table public.driver_locations
  add column lat double precision generated always as (extensions.ST_Y(location::extensions.geometry)) stored,
  add column lng double precision generated always as (extensions.ST_X(location::extensions.geometry)) stored;
