-- A booked piece keeps the description the shopper saw, so edits wait until the booking closes.
create function update_listing(p_listing uuid, p_title text, p_category category, p_audience audience, p_colour text, p_price int)
returns void language plpgsql set search_path = public as $$
begin
  perform 1 from listing_sizes where listing_id = p_listing for update;
  if exists (select 1 from bookings where listing_id = p_listing
      and status in ('pending_payment', 'awaiting_shop', 'confirmed')) then
    raise exception 'OPEN_BOOKING';
  end if;
  update listings set title = p_title, category = p_category, audience = p_audience, colour = p_colour,
    price = p_price, updated_at = now() where id = p_listing;
end $$;

revoke execute on function public.update_listing(uuid,text,category,audience,text,int) from public, anon, authenticated;
grant execute on function public.update_listing(uuid,text,category,audience,text,int) to service_role;
