-- Gift and family Premium (run once in Supabase -> SQL Editor -> Run). Safe to run twice.
create table if not exists public.premium_grants (
  id             uuid primary key default gen_random_uuid(),
  email          text not null,
  source         text not null check (source in ('gift', 'family')),
  purchaser_email text,
  stripe_session text not null,
  expires_at     timestamptz not null,
  created_at     timestamptz not null default now(),
  unique (stripe_session, email)
);
create index if not exists premium_grants_email on public.premium_grants (lower(email));
alter table public.premium_grants enable row level security;
drop policy if exists "read own grants" on public.premium_grants;
create policy "read own grants" on public.premium_grants
  for select using (lower(email) = lower(auth.jwt() ->> 'email'));
