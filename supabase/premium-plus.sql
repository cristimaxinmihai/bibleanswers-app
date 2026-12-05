-- Premium Plus: which paid plan a subscriber is on ('premium' or 'plus').
alter table public.profiles add column if not exists plan text;

-- Only the server (Stripe webhook, service key) may change billing fields.
-- A signed-in user can still update the rest of their own profile (e.g. daily_email).
create or replace function public.protect_profile_billing()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    new.plan := old.plan;
    new.subscription_status := old.subscription_status;
    new.current_period_end := old.current_period_end;
    new.stripe_customer_id := old.stripe_customer_id;
    new.questions_used_today := old.questions_used_today;
    new.questions_day := old.questions_day;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_billing on public.profiles;
create trigger protect_profile_billing
  before update on public.profiles
  for each row execute function public.protect_profile_billing();

-- Gift / family Premium: remember which ending-soon emails were sent (30 and 7 days before).
alter table public.premium_grants add column if not exists reminded_30 timestamptz;
alter table public.premium_grants add column if not exists reminded_7 timestamptz;
