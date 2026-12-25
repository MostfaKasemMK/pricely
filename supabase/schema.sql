-- PRICELY — Postgres schema for the Supabase backend.
-- This is the server-side shape of what the app already stores on the device.
-- Apply it in a Supabase project, then the client swaps its local store for the
-- Supabase adapter without touching the pricing engine.

create extension if not exists "pgcrypto";

-- One row per designer. Mirrors the onboarding profile.
create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default '',
  country text not null check (country in ('EG','SA')),
  currency text not null check (currency in ('EGP','SAR')),
  specialization text not null default 'logo',
  years_experience int not null default 0 check (years_experience >= 0),
  level text not null check (level in ('junior','mid','senior','expert')),
  monthly_expenses numeric(12,2) not null default 0 check (monthly_expenses >= 0),
  target_monthly_income numeric(12,2) not null default 0 check (target_monthly_income >= 0),
  monthly_hours numeric(6,2) not null default 0 check (monthly_hours >= 0),
  billable_hours numeric(6,2) not null default 0 check (billable_hours >= 0),
  current_hourly_rate numeric(12,2) not null default 0,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Saved calculations. Snapshots are stored so a later settings or benchmark
-- change can never rewrite a price that was already quoted.
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references profiles(id) on delete cascade,
  quote_number text not null,
  title text not null default '',
  client_name text not null default '',
  service text not null,
  input jsonb not null,
  profile_snapshot jsonb not null,
  settings_snapshot jsonb not null,
  result jsonb not null,
  market_snapshot jsonb,
  status text not null default 'draft' check (status in ('draft','quoted','accepted','declined','completed')),
  quoted_price numeric(12,2),
  accepted_price numeric(12,2),
  paid_amount numeric(12,2),
  actual_hours numeric(6,2),
  demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Market benchmarks. A row only counts as verified when verified_at, a source
-- URL, a sample size and a confidence score are all present.
create table if not exists benchmarks (
  id uuid primary key default gen_random_uuid(),
  country text not null check (country in ('EG','SA')),
  currency text not null check (currency in ('EGP','SAR')),
  service text not null,
  level text not null default 'any',
  segment text not null default 'any',
  min_price numeric(12,2) not null check (min_price > 0),
  median_price numeric(12,2) not null,
  max_price numeric(12,2) not null,
  source_url text not null,
  collected_at date not null,
  verified_at date,
  sample_size int not null check (sample_size > 0),
  confidence numeric(3,2) not null check (confidence between 0 and 1),
  methodology text not null default '',
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint benchmark_price_order check (median_price >= min_price and max_price >= median_price)
);

create table if not exists audit_log (
  id uuid primary key default gen_random_uuid(),
  actor uuid references profiles(id),
  action text not null,
  target text not null default '',
  detail text not null default '',
  at timestamptz not null default now()
);

create table if not exists feedback (
  id uuid primary key default gen_random_uuid(),
  owner uuid references profiles(id) on delete cascade,
  message text not null,
  contact text not null default '',
  at timestamptz not null default now()
);

-- Row Level Security: a designer only ever sees their own rows.
alter table profiles enable row level security;
alter table projects enable row level security;
alter table benchmarks enable row level security;
alter table audit_log enable row level security;
alter table feedback enable row level security;

create policy "own profile" on profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "own projects" on projects for all using (auth.uid() = owner) with check (auth.uid() = owner);
create policy "own feedback" on feedback for all using (auth.uid() = owner) with check (auth.uid() = owner);

-- Benchmarks are readable by every signed-in designer, but only administrators
-- (a role kept in app_metadata by the service role) may write them.
create policy "read benchmarks" on benchmarks for select using (auth.role() = 'authenticated');
create policy "admin writes benchmarks" on benchmarks for all
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "read own audit" on audit_log for select
  using (auth.uid() = actor or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "write own audit" on audit_log for insert with check (auth.uid() = actor);

create index if not exists projects_owner_created on projects (owner, created_at desc);
create index if not exists benchmarks_lookup on benchmarks (country, service, level, segment, currency);
