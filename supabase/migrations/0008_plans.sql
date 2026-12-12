-- Shops pay two ways: a monthly plan, and a commission on each ₹99 that depends on the plan.
create table plans (
  id text primary key check (id in ('free', 'pro')),
  name text not null,
  price_monthly int not null check (price_monthly >= 0),
  piece_limit int not null check (piece_limit > 0),
  commission_percent int not null check (commission_percent between 0 and 100)
);
insert into plans values ('free', 'Free', 0, 30, 20), ('pro', 'Pro', 499, 500, 0);

alter table shops add column plan_id text not null default 'free' references plans,
  add column plan_until timestamptz;

create table subscription_payments (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops on delete cascade,
  plan_id text not null references plans,
  months int not null check (months between 1 and 24),
  amount int not null check (amount >= 0),
  reference text not null,
  created_at timestamptz not null default now()
);
create unique index subscription_reference_once on subscription_payments (lower(btrim(reference)));

alter table payments add column commission int not null default 0;

-- A paid plan that has run out falls back to Free.
create function shop_plan(p_shop uuid) returns plans language sql stable set search_path = public as $$
  select p.* from shops s
  join plans p on p.id = case when s.plan_until > now() then s.plan_id else 'free' end
  where s.id = p_shop
$$;

-- Fixed when the money arrives, so a later plan change does not alter what was earned.
create function set_commission() returns trigger language plpgsql set search_path = public as $$
begin
  select round(new.amount * (shop_plan(b.shop_id)).commission_percent / 100.0) into new.commission
  from bookings b where b.id = new.booking_id;
  return new;
end $$;
create trigger payments_commission before insert on payments for each row execute function set_commission();

create function check_piece_limit() returns trigger language plpgsql set search_path = public as $$
begin
  -- Locks the shop so two uploads at once cannot both take the last place.
  perform 1 from shops where id = new.shop_id for update;
  if (select count(*) from listings l where l.shop_id = new.shop_id and l.status <> 'removed'
      and (not exists (select 1 from listing_sizes z where z.listing_id = l.id)
        or exists (select 1 from listing_sizes z where z.listing_id = l.id and z.status <> 'sold')))
     >= (shop_plan(new.shop_id)).piece_limit then
    raise exception 'PLAN_LIMIT';
  end if;
  return new;
end $$;
create trigger listings_plan_limit before insert on listings for each row execute function check_piece_limit();

create function activate_plan(p_shop uuid, p_plan text, p_months int, p_amount int, p_reference text)
returns shops language plpgsql set search_path = public as $$
declare s shops;
begin
  select * into s from shops where id = p_shop for update;
  insert into subscription_payments (shop_id, plan_id, months, amount, reference)
  values (p_shop, p_plan, p_months, p_amount, p_reference);
  -- Renewing early adds on to the time already paid for.
  update shops set plan_id = p_plan,
    plan_until = greatest(now(), case when s.plan_id = p_plan then s.plan_until end) + make_interval(months => p_months)
  where id = p_shop returning * into s;
  return s;
end $$;

do $$
declare t text; f text;
begin
  foreach t in array array['plans', 'subscription_payments'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
  foreach f in array array['shop_plan(uuid)', 'activate_plan(uuid,text,int,int,text)', 'set_commission()', 'check_piece_limit()'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
