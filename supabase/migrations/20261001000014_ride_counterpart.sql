-- Migration 14: lets the two people on a ride see each other's contact details, and nobody else.
-- RLS correctly hides other users' profiles/vehicles, so this narrow SECURITY DEFINER function
-- exposes only what is needed (name, phone, plate, rating) and only while the ride is active or just completed.
create or replace function public.ride_counterpart(p_ride_id uuid)
returns table (
  full_name     text,
  phone         text,
  plate_number  text,
  vehicle_model text,
  vehicle_color text,
  avg_rating    numeric,
  rating_count  integer
)
language plpgsql stable security definer set search_path = public as $$
declare v_ride public.rides;
begin
  select * into v_ride from public.rides where id = p_ride_id;
  if not found or auth.uid() is null then
    raise exception 'Ride not found' using errcode = 'P0002';
  end if;
  if auth.uid() not in (v_ride.passenger_id, v_ride.driver_id) then
    raise exception 'Not your ride' using errcode = '42501';
  end if;
  if v_ride.driver_id is null
     or v_ride.status not in ('DRIVER_ACCEPTED', 'DRIVER_ARRIVED', 'TRIP_STARTED', 'TRIP_COMPLETED') then
    raise exception 'No counterpart available for this ride yet' using errcode = 'P0002';
  end if;

  if auth.uid() = v_ride.passenger_id then
    -- The passenger sees the driver: name, phone, vehicle and average rating.
    return query
      select p.full_name, p.phone, v.plate_number, v.model, v.color,
             (select round(avg(r.stars)::numeric, 1) from public.ratings r where r.driver_id = v_ride.driver_id),
             (select count(*)::integer from public.ratings r where r.driver_id = v_ride.driver_id)
        from public.profiles p
        left join public.vehicles v on v.driver_id = p.id
       where p.id = v_ride.driver_id;
  else
    -- The driver sees the passenger: name and phone only.
    return query
      select p.full_name, p.phone, null::text, null::text, null::text, null::numeric, null::integer
        from public.profiles p
       where p.id = v_ride.passenger_id;
  end if;
end $$;
revoke all on function public.ride_counterpart(uuid) from public;
grant execute on function public.ride_counterpart(uuid) to authenticated;
