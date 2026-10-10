-- Admin write access on operational tables (approvals, vehicle verification,
-- pricing, plans). Everything else stays through SECURITY DEFINER functions.
create policy drivers_admin_update on public.drivers for update
  using (public.current_role() = 'ADMIN') with check (public.current_role() = 'ADMIN');
create policy vehicles_admin_update on public.vehicles for update
  using (public.current_role() = 'ADMIN') with check (public.current_role() = 'ADMIN');
create policy pricing_configs_admin_insert on public.pricing_configs for insert
  with check (public.current_role() = 'ADMIN');
create policy subscription_plans_admin_update on public.subscription_plans for update
  using (public.current_role() = 'ADMIN') with check (public.current_role() = 'ADMIN');
create policy profiles_admin_update_status on public.profiles for update
  using (public.current_role() = 'ADMIN') with check (public.current_role() = 'ADMIN');

-- Scheduled maintenance. pg_cron is a Supabase-managed extension; this
-- statement is a no-op locally and runs for real only on a Supabase project.
do $outer$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('expire_stale_offers_and_searches', '*/1 * * * *',
      $cron$select public.expire_stale_offers_and_searches();$cron$);
  end if;
end $outer$;
