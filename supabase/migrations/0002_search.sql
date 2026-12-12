create function search_listings(
  p_lat double precision, p_lng double precision, p_radius_km double precision,
  p_category category default null, p_audience audience default null, p_colour text default null,
  p_size text default null, p_min int default null, p_max int default null
) returns table (
  listing_id uuid, title text, price int, colour text, image_path text,
  shop_id uuid, shop_name text, distance_km double precision
) language sql stable set search_path = public, extensions as $$
  select l.id, l.title, l.price, l.colour,
    (select i.storage_path from listing_images i where i.listing_id = l.id order by i.position limit 1),
    s.id, s.name,
    st_distance(s.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography) / 1000 as distance_km
  from shops s
  join listings l on l.shop_id = s.id
  where s.status = 'live'
    and l.status = 'live'
    and l.last_confirmed_at > now() - interval '14 days'
    and st_dwithin(s.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography, p_radius_km * 1000)
    and (p_category is null or l.category = p_category)
    and (p_audience is null or l.audience = p_audience)
    and (p_colour is null or l.colour = p_colour)
    and (p_min is null or l.price >= p_min)
    and (p_max is null or l.price <= p_max)
    and exists (select 1 from listing_sizes z
      where z.listing_id = l.id and z.status = 'available' and (p_size is null or z.size = p_size))
  order by distance_km, l.created_at desc
  limit 200
$$;

revoke execute on function search_listings from public, anon, authenticated;
grant execute on function search_listings to service_role;
