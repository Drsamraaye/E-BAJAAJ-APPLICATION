#!/usr/bin/env bash
# Runs the pgTAP suite against a scratch database. Intended for local/CI use
# before `supabase db push`; `supabase test db` does the equivalent once the
# project is linked to Supabase CLI.
set -euo pipefail
DB=bajaaj_pgtap_ci
psql -U postgres -c "drop database if exists $DB" >/dev/null
psql -U postgres -c "create database $DB" >/dev/null
psql -U postgres -d "$DB" -v ON_ERROR_STOP=1 -c "
  create extension if not exists pgcrypto;
  create extension if not exists pgtap;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid());
  create or replace function auth.uid() returns uuid language sql stable as
    \$\$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid \$\$;
" >/dev/null
# Simulate Supabase: `authenticated` gets full DML by default; our migrations must revoke what clients may not do.
psql -U postgres -d "$DB" -v ON_ERROR_STOP=1 -c "
  do \$\$ begin
    if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
    if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  end \$\$;
  grant usage on schema public, auth to authenticated;
  grant execute on all functions in schema auth to authenticated;
  alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
  alter default privileges in schema public grant execute on functions to authenticated;
" >/dev/null
for f in "$(dirname "$0")"/../migrations/*.sql; do
  psql -U postgres -d "$DB" -v ON_ERROR_STOP=1 -f "$f" >/dev/null
done
for t in "$(dirname "$0")"/0*.sql; do
  psql -U postgres -d "$DB" -v ON_ERROR_STOP=1 -f "$t"
done
