-- Stage 2 of the warm home page (run once in Supabase -> SQL Editor -> Run).
-- Safe to run twice: everything is "if not exists" / "drop policy if exists".
-- Until this runs, the site keeps working: these features simply stay local or hidden.

-- 1) Progress that follows the account across devices:
--    streak, reading plans, prayer journal, badges. One row per person.
create table if not exists public.user_progress (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint user_progress_size check (pg_column_size(data) < 200000)
);
alter table public.user_progress enable row level security;

drop policy if exists "read own progress" on public.user_progress;
create policy "read own progress" on public.user_progress
  for select using (auth.uid() = user_id);
drop policy if exists "insert own progress" on public.user_progress;
create policy "insert own progress" on public.user_progress
  for insert with check (auth.uid() = user_id);
drop policy if exists "update own progress" on public.user_progress;
create policy "update own progress" on public.user_progress
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "delete own progress" on public.user_progress;
create policy "delete own progress" on public.user_progress
  for delete using (auth.uid() = user_id);

-- 2) Saved answers to questions people ask again and again.
--    Only /api/ask (service key) reads and writes it. No public access.
create table if not exists public.answer_cache (
  question_key text primary key,
  question     text not null,
  answer       text not null,
  hits         integer not null default 0,
  created_at   timestamptz not null default now()
);
alter table public.answer_cache enable row level security;

-- 3) One short devotional a day, the same for everyone (one AI call per day).
create table if not exists public.devotionals (
  day        date primary key,
  verse_ref  text not null,
  verse_text text not null,
  title      text not null,
  body       text not null,
  question   text not null,
  created_at timestamptz not null default now()
);
alter table public.devotionals enable row level security;
drop policy if exists "anyone reads devotionals" on public.devotionals;
create policy "anyone reads devotionals" on public.devotionals for select using (true);

-- 4) Prayer wall. Everything goes through /api/prayer-wall (service key),
--    which filters posts, limits how often people post and hides reported ones.
create table if not exists public.prayer_requests (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references auth.users (id) on delete cascade,
  display_name text not null default 'Anonymous',
  body         text not null check (char_length(body) between 5 and 280),
  prayed_count integer not null default 0,
  report_count integer not null default 0,
  hidden       boolean not null default false,
  created_at   timestamptz not null default now()
);
create index if not exists prayer_requests_visible on public.prayer_requests (hidden, created_at desc);
alter table public.prayer_requests enable row level security;

-- Who already prayed for / reported a request (by account or by browser id), so each counts once.
create table if not exists public.prayer_actions (
  request_id uuid not null references public.prayer_requests (id) on delete cascade,
  actor      text not null,
  action     text not null check (action in ('prayed', 'report')),
  created_at timestamptz not null default now(),
  primary key (request_id, actor, action)
);
alter table public.prayer_actions enable row level security;

-- MODERATION, by hand: to hide a request
--   update public.prayer_requests set hidden = true where id = '...';
-- To see what was reported:
--   select id, body, report_count, hidden, created_at from public.prayer_requests
--   where report_count > 0 order by created_at desc;
