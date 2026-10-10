-- Admin/ops read helper: online, approved drivers within radius_m of a point,
-- nearest first. Not used by matching (see request_ride()); for support tooling.
create or replace function public.drivers_within_radius(p_lat double precision, p_lng double precision, p_radius_m integer)
returns table (driver_id uuid, full_name text, phone text, distance_m double precision, updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select d.id, p.full_name, p.phone,
         extensions.ST_Distance(dl.location, extensions.ST_SetSRID(extensions.ST_MakePoint(p_lng, p_lat), 4326)::extensions.geography),
         dl.updated_at
    from public.drivers d
    join public.profiles p on p.id = d.id
    join public.driver_locations dl on dl.driver_id = d.id
   where d.driver_status = 'ONLINE'
     and extensions.ST_DWithin(dl.location, extensions.ST_SetSRID(extensions.ST_MakePoint(p_lng, p_lat), 4326)::extensions.geography, p_radius_m)
   order by 4;
$$;
revoke all on function public.drivers_within_radius(double precision, double precision, integer) from public;
grant execute on function public.drivers_within_radius(double precision, double precision, integer) to authenticated;
