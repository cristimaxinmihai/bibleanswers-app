-- Private dashboard (askbibleanswers.com/panou): visitor counter, sign-in codes and the numbers.
-- Run once in Supabase, SQL Editor. Adds only the schema "panou" and the four panou_* functions below.
-- No existing table, row, rule or function is changed, and nothing here can be reached from a browser:
-- only the site's own server (service key) may call the functions.
-- Nothing personal is kept about visitors: a random code from a cookie, the hour, and which page was opened.
begin;
set local lock_timeout = '5s';

create schema panou;
revoke all on schema panou from public;

create table panou.visits (             -- one row per visitor code per day (America/Chicago time)
  day date not null,
  visitor uuid not null,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  views int not null default 0,
  primary key (day, visitor)
);
create table panou.pages (day date not null, hour smallint not null, path text not null, n int not null default 0, primary key (day, hour, path));
create table panou.owners (email text primary key check (email = lower(email)));
create table panou.codes (id bigint generated always as identity primary key, email text not null, code_hash text not null, tries int not null default 0, used boolean not null default false, at timestamptz not null default now());
comment on table panou.owners is 'Who may open askbibleanswers.com/panou. Delete a row to take the access away at once.';
alter table panou.visits enable row level security;
alter table panou.pages enable row level security;
alter table panou.owners enable row level security;
alter table panou.codes enable row level security;

create function panou.today() returns date language sql stable set search_path = '' as $$ select (now() at time zone 'America/Chicago')::date $$;

-- a visitor is on the site (and, with p_path, has opened a page)
create function public.panou_hit(p_visitor uuid, p_path text default null) returns boolean
language plpgsql security definer set search_path = panou, pg_temp as $$
declare d date := panou.today(); v int;
begin
  if p_visitor is null or (p_path is not null and p_path !~ '^/[a-z0-9/_.-]{0,140}$') then return false; end if;
  insert into panou.visits as t (day, visitor, views) values (d, p_visitor, (p_path is not null)::int)
    on conflict (day, visitor) do update set last_at = now(), views = t.views + excluded.views
    returning views into v;
  if p_path is not null and v <= 300 then  -- one visitor can add at most 300 pages a day
    insert into panou.pages as p (day, hour, path, n) values (d, extract(hour from now() at time zone 'America/Chicago'), p_path, 1)
      on conflict (day, hour, path) do update set n = p.n + 1;
  end if;
  return true;
end $$;

-- may this address open the dashboard?
create function public.panou_owner(p_email text) returns boolean
language sql stable security definer set search_path = panou, pg_temp as $$
  select exists (select 1 from panou.owners where email = lower(trim(p_email))) $$;

-- sign-in. Without p_code: makes a code, which the server e-mails. With p_code: checks it.
-- Any code sent in the last 15 minutes is good, one use, 5 wrong tries in 15 minutes for one address.
create function public.panou_login(p_email text, p_code text default null) returns json
language plpgsql security definer set search_path = panou, pg_temp as $$
declare v_email text := lower(trim(p_email)); v_code text; v_id bigint; h text;
begin
  delete from panou.codes where at < now() - interval '1 day';
  if not exists (select 1 from panou.owners where email = v_email) then return json_build_object('ok', false, 'reason', 'noaccess'); end if;
  perform pg_advisory_xact_lock(hashtext('panou_codes'));
  if p_code is null then
    if exists (select 1 from panou.codes where email = v_email and at > now() - interval '30 seconds')
       or (select count(*) from panou.codes where email = v_email) >= 10 then
      return json_build_object('ok', false, 'reason', 'rate');
    end if;
    -- 6 digits from the server's strong random source
    v_code := lpad(((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 7))::bit(28)::int) % 1000000)::text, 6, '0');
    insert into panou.codes (email, code_hash) values (v_email, encode(sha256(convert_to(v_email || '|' || v_code, 'UTF8')), 'hex'));
    return json_build_object('ok', true, 'code', v_code);
  end if;
  h := encode(sha256(convert_to(v_email || '|' || p_code, 'UTF8')), 'hex');
  select id into v_id from panou.codes where email = v_email and not used and at > now() - interval '15 minutes' order by id desc limit 1;
  if v_id is null or (select sum(tries) from panou.codes where email = v_email and at > now() - interval '15 minutes') >= 5 then
    return json_build_object('ok', false, 'reason', 'expired');
  end if;
  if not exists (select 1 from panou.codes where email = v_email and not used and at > now() - interval '15 minutes' and code_hash = h) then
    update panou.codes set tries = tries + 1 where id = v_id;
    return json_build_object('ok', false, 'reason', 'code');
  end if;
  update panou.codes set used = true where email = v_email; -- signing in ends the other codes too
  return json_build_object('ok', true);
end $$;

-- the numbers. p_from null = since counting began. p_live = only who is on the site now. p_last24 = the last 24 hours.
create function public.panou_stats(p_from date default null, p_to date default null, p_live boolean default false, p_last24 boolean default false) returns json
language plpgsql stable security definer set search_path = panou, pg_temp as $$
declare
  t date := panou.today(); nowh int := extract(hour from now() at time zone 'America/Chicago');
  h0 timestamptz := date_trunc('hour', now()) - interval '23 hours';
  v_first date; f date; e date; g text; s json; o json; v_n int; v_views bigint; v_top json;
begin
  o := json_build_object('ok', true, 'today', t,
    'online', (select count(distinct visitor) from panou.visits where day >= t - 1 and last_at > now() - interval '130 seconds'),
    'visitorsToday', (select count(*) from panou.visits where day = t));
  if p_live then return o; end if;
  select min(day) into v_first from panou.visits;
  if p_last24 then
    f := t - 1; e := t; g := 'hour';
    select count(distinct visitor) into v_n from panou.visits where day >= f and last_at > now() - interval '24 hours';
    select json_agg(json_build_object('k', extract(hour from x at time zone 'America/Chicago')::int, 'v', (select count(distinct visitor) from panou.visits
        where day >= f and last_at >= x and first_at < x + interval '1 hour' and (first_at >= x or x = h0))) order by x)
      into s from generate_series(h0, h0 + interval '23 hours', interval '1 hour') x;
  else
    e := least(coalesce(p_to, t), t); f := least(greatest(coalesce(p_from, v_first, t), coalesce(v_first, t)), e);
    g := case when f = e then 'hour' when e - f <= 92 then 'day' else 'month' end;
    select count(distinct visitor) into v_n from panou.visits where day between f and e;
    if g = 'hour' then
      select json_agg(json_build_object('k', h, 'v', (select count(*) from panou.visits where day = e and extract(hour from first_at at time zone 'America/Chicago') = h)) order by h) into s from generate_series(0, 23) h;
    elsif g = 'day' then
      select json_agg(json_build_object('k', x::date, 'v', coalesce(n, 0)) order by x) into s
        from generate_series(f::timestamp, e::timestamp, interval '1 day') x left join (select day, count(*) n from panou.visits where day between f and e group by day) c on c.day = x::date;
    else
      select json_agg(json_build_object('k', to_char(x, 'YYYY-MM'), 'v', coalesce(n, 0)) order by x) into s
        from generate_series(date_trunc('month', f::timestamp), e::timestamp, interval '1 month') x
        left join (select date_trunc('month', day::timestamp) m, count(distinct visitor) n from panou.visits where day between f and e group by 1) c on c.m = x;
    end if;
  end if;
  with p as (select path, sum(n) n from panou.pages
      where case when p_last24 then day = t or (day = t - 1 and hour >= nowh) else day between f and e end group by path)
    select (select coalesce(sum(n), 0) from p), (select coalesce(json_agg(json_build_array(path, n) order by n desc, path), '[]'::json) from (select * from p order by n desc, path limit 100) x)
    into v_views, v_top;
  return (o::jsonb || jsonb_build_object('since', v_first, 'from', f, 'to', e, 'grain', g, 'visitors', v_n, 'views', v_views, 'series', s, 'top', v_top,
    'start', case when p_last24 then now() - interval '24 hours' when p_from is null then null else p_from::timestamp at time zone 'America/Chicago' end,
    'end', case when p_last24 or e = t then now() else (e + 1)::timestamp at time zone 'America/Chicago' end))::json;
end $$;

revoke all on function panou.today() from public;
revoke all on function public.panou_hit(uuid, text), public.panou_owner(text), public.panou_login(text, text), public.panou_stats(date, date, boolean, boolean) from public, anon, authenticated;
grant execute on function public.panou_hit(uuid, text), public.panou_owner(text), public.panou_login(text, text), public.panou_stats(date, date, boolean, boolean) to service_role;

-- who may open it: the addresses are not written in this file
insert into panou.owners (email) values ('put-the-owner-address-here@example.com');
commit;
