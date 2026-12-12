-- A full catalogue: each piece has a type (jeans, sneakers, saree...), and optionally a fabric and occasion.
-- The old four categories become types; the app groups types into topwear, footwear and the rest.
alter table listings add column item_type text, add column fabric text, add column occasion text;

update listings set item_type = case
  when category = 'winter_wear' and title ilike '%jacket%' then 'jacket'
  when category = 'winter_wear' and title ilike '%hoodie%' then 'hoodie'
  when category = 'winter_wear' then 'sweater'
  when category = 'summer_wear' and audience = 'women' then 'dress'
  when category = 'summer_wear' then 'tshirt'
  when category = 'ethnic' and audience = 'women' then 'saree'
  when category = 'ethnic' then 'kurta'
  else 'bag'
end;
alter table listings alter column item_type set not null;

drop function search_listings(double precision, double precision, double precision, category, audience, text, text, int, int);
drop function update_listing(uuid, text, category, audience, text, int);
alter table listings drop column category;
drop type category;

-- Every piece near the shopper that can be booked. The app filters and sorts these on the phone.
create function search_listings(p_lat double precision, p_lng double precision, p_radius_km double precision)
returns table (
  listing_id uuid, title text, price int, colour text, item_type text, audience audience, fabric text, occasion text,
  sizes text[], image_path text, shop_id uuid, shop_name text, distance_km double precision,
  delivers_here boolean, created_at timestamptz
) language sql stable set search_path = public, extensions as $$
  select l.id, l.title, l.price, l.colour, l.item_type, l.audience, l.fabric, l.occasion,
    z.sizes,
    (select i.storage_path from listing_images i where i.listing_id = l.id order by i.position limit 1),
    s.id, s.name, d.km,
    s.delivers and d.km <= coalesce(s.delivery_radius_km, 0),
    l.created_at
  from shops s
  join listings l on l.shop_id = s.id
  cross join lateral (select st_distance(s.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography) / 1000 as km) d
  cross join lateral (select array_agg(size) as sizes from listing_sizes
    where listing_id = l.id and status = 'available') z
  where s.status = 'live'
    and l.status = 'live'
    and l.last_confirmed_at > now() - interval '14 days'
    and st_dwithin(s.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography, p_radius_km * 1000)
    and z.sizes is not null
  order by d.km, l.created_at desc
  limit 1000
$$;

-- A booked piece keeps the description the shopper saw, so edits wait until the booking closes.
create function update_listing(p_listing uuid, p_title text, p_type text, p_audience audience, p_colour text,
  p_price int, p_fabric text, p_occasion text)
returns void language plpgsql set search_path = public as $$
begin
  perform 1 from listing_sizes where listing_id = p_listing for update;
  if exists (select 1 from bookings where listing_id = p_listing
      and status in ('pending_payment', 'awaiting_shop', 'confirmed')) then
    raise exception 'OPEN_BOOKING';
  end if;
  update listings set title = p_title, item_type = p_type, audience = p_audience, colour = p_colour,
    price = p_price, fabric = p_fabric, occasion = p_occasion, updated_at = now() where id = p_listing;
end $$;

revoke execute on function public.search_listings(double precision, double precision, double precision) from public, anon, authenticated;
grant execute on function public.search_listings(double precision, double precision, double precision) to service_role;
revoke execute on function public.update_listing(uuid,text,text,audience,text,int,text,text) from public, anon, authenticated;
grant execute on function public.update_listing(uuid,text,text,audience,text,int,text,text) to service_role;
