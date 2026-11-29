-- Daily encouragement (run once in Supabase -> SQL Editor -> Run).
-- Safe to run twice: everything is "if not exists" / "drop policy if exists".

-- 1) What each person asked to be encouraged about.
create table if not exists public.encouragement_profiles (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  topics        text[] not null default '{}',
  about         text check (about is null or char_length(about) <= 300),
  email_enabled boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

alter table public.encouragement_profiles enable row level security;

drop policy if exists "read own encouragement profile" on public.encouragement_profiles;
create policy "read own encouragement profile" on public.encouragement_profiles
  for select using (auth.uid() = user_id);

drop policy if exists "delete own encouragement profile" on public.encouragement_profiles;
create policy "delete own encouragement profile" on public.encouragement_profiles
  for delete using (auth.uid() = user_id);
-- Inserts and updates go through /api/encouragement (service key), which checks the topics.

-- 2) One encouragement per person per day.
create table if not exists public.daily_encouragements (
  user_id    uuid not null references auth.users (id) on delete cascade,
  day        date not null,
  verse_ref  text not null,
  verse_text text not null,
  message    text not null,
  emailed_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

alter table public.daily_encouragements enable row level security;

drop policy if exists "read own encouragements" on public.daily_encouragements;
create policy "read own encouragements" on public.daily_encouragements
  for select using (auth.uid() = user_id);

-- 3) Check: both tables exist with RLS on (expect 2 rows, rowsecurity = true).
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('encouragement_profiles', 'daily_encouragements');
