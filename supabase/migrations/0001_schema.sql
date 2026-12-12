create extension if not exists postgis with schema extensions;

create type shop_status as enum ('pending', 'live', 'paused');
create type category as enum ('winter_wear', 'summer_wear', 'ethnic', 'other');
create type audience as enum ('men', 'women', 'kids');
create type listing_status as enum ('draft', 'live', 'removed');
create type size_status as enum ('available', 'held', 'sold');
create type booking_mode as enum ('pickup', 'delivery');
create type booking_status as enum ('pending_payment', 'awaiting_shop', 'confirmed', 'not_available',
  'not_bought', 'picked_up', 'delivered', 'no_show', 'expired', 'cancelled');
create type payment_status as enum ('paid', 'refund_due', 'refunded', 'kept');

create table shops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_name text not null,
  whatsapp_number text not null,
  address text not null,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  location extensions.geography(point, 4326) generated always as
    (extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography) stored,
  hours text not null default '',
  delivers boolean not null default false,
  delivery_radius_km numeric,
  status shop_status not null default 'pending',
  created_at timestamptz not null default now()
);
create index shops_location_idx on shops using gist (location);

create table listings (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops on delete cascade,
  title text not null,
  category category not null,
  audience audience not null,
  colour text not null,
  price int not null check (price >= 99),
  status listing_status not null default 'draft',
  last_confirmed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index listings_shop_idx on listings (shop_id);

create table listing_sizes (
  listing_id uuid not null references listings on delete cascade,
  size text not null,
  status size_status not null default 'available',
  primary key (listing_id, size)
);

create table listing_images (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings on delete cascade,
  storage_path text not null,
  position int not null default 0
);
create index listing_images_listing_idx on listing_images (listing_id);

create table shoppers (
  id uuid primary key references auth.users on delete cascade,
  phone text not null,
  name text,
  created_at timestamptz not null default now()
);

create table bookings (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  listing_id uuid not null references listings,
  shop_id uuid not null references shops,
  shopper_id uuid not null references shoppers,
  size text not null,
  mode booking_mode not null,
  delivery_address text,
  price int not null,
  status booking_status not null default 'pending_payment',
  created_at timestamptz not null default now(),
  awaiting_since timestamptz,
  answered_at timestamptz,
  hold_until timestamptz
);
create index bookings_status_idx on bookings (status, created_at);
create index bookings_shopper_idx on bookings (shopper_id);

create table payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references bookings on delete cascade,
  amount int not null,
  reference text not null,
  status payment_status not null default 'paid',
  refund_reason text,
  shop_paid_out_at timestamptz,
  created_at timestamptz not null default now()
);

create table events (
  id bigint generated always as identity primary key,
  type text not null check (type in ('search', 'listing_view', 'booking')),
  shop_id uuid references shops on delete cascade,
  listing_id uuid references listings on delete cascade,
  shopper_id uuid references shoppers on delete set null,
  created_at timestamptz not null default now()
);
create index events_created_idx on events (created_at);

-- Only server code (service role) touches these tables.
do $$
declare t text;
begin
  foreach t in array array['shops','listings','listing_sizes','listing_images','shoppers','bookings','payments','events'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 5242880, array['image/jpeg'])
on conflict (id) do nothing;
