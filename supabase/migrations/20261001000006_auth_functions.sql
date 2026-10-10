-- Identity functions. SECURITY DEFINER so they can write to profiles/drivers
-- regardless of RLS, but each one derives identity from auth.uid(), never
-- from a client-supplied id, and the role is hardcoded per function.

create or replace function public.register_passenger(p_full_name text, p_phone text)
returns public.profiles
language plpgsql security definer set search_path = public as $$
declare v_profile public.profiles;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;
  insert into public.profiles (id, role, full_name, phone)
  values (auth.uid(), 'PASSENGER', p_full_name, p_phone)
  on conflict (id) do update set full_name = excluded.full_name
  returning * into v_profile;
  return v_profile;
end $$;
revoke all on function public.register_passenger(text, text) from public;
grant execute on function public.register_passenger(text, text) to authenticated;

create or replace function public.register_driver(
  p_full_name text, p_phone text, p_national_id text,
  p_plate_number text, p_vehicle_model text default null, p_vehicle_color text default null
) returns public.profiles
language plpgsql security definer set search_path = public as $$
declare v_profile public.profiles;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;
  insert into public.profiles (id, role, full_name, phone)
  values (auth.uid(), 'DRIVER', p_full_name, p_phone)
  on conflict (id) do update set full_name = excluded.full_name
  returning * into v_profile;

  insert into public.drivers (id, national_id_number)
  values (auth.uid(), p_national_id)
  on conflict (id) do nothing;

  insert into public.vehicles (driver_id, plate_number, model, color)
  values (auth.uid(), upper(p_plate_number), p_vehicle_model, p_vehicle_color)
  on conflict (driver_id) do nothing;

  return v_profile;
end $$;
revoke all on function public.register_driver(text, text, text, text, text, text) from public;
grant execute on function public.register_driver(text, text, text, text, text, text) to authenticated;

-- Helper used throughout RLS policies and functions.
create or replace function public.current_role() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;
