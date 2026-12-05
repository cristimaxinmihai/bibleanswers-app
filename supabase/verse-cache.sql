-- Saved Bible verses (five public-domain translations), so each verse is downloaded only once.
create table if not exists public.verse_cache (
  translation text not null,
  ref text not null,
  text text not null,
  created_at timestamptz not null default now(),
  primary key (translation, ref)
);
alter table public.verse_cache enable row level security;
-- No policies: only the server (service key) reads and writes this table.
