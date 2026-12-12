-- One open booking per piece, whatever else goes wrong.
create unique index bookings_one_open_per_size on bookings (listing_id, size)
  where status in ('pending_payment', 'awaiting_shop', 'confirmed');

create function set_piece(p_listing uuid, p_size text, p_status size_status)
returns void language sql set search_path = public as $$
  update listing_sizes set status = p_status where listing_id = p_listing and size = p_size
$$;

create function expire_unpaid() returns int language plpgsql set search_path = public as $$
declare n int;
begin
  with gone as (
    update bookings set status = 'expired'
    where status = 'pending_payment' and created_at < now() - interval '2 hours'
    returning listing_id, size
  ), freed as (
    update listing_sizes z set status = 'available' from gone
    where z.listing_id = gone.listing_id and z.size = gone.size and z.status = 'held'
  )
  select count(*) into n from gone;
  return n;
end $$;

create function create_booking(p_shopper uuid, p_listing uuid, p_size text, p_mode booking_mode, p_address text)
returns bookings language plpgsql set search_path = public as $$
declare
  l listings; s shops; b bookings;
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  new_code text;
begin
  perform expire_unpaid();
  -- Serialises one shopper's requests so the unpaid limit cannot be raced.
  perform 1 from shoppers where id = p_shopper for update;
  if not found then raise exception 'UNAVAILABLE'; end if;
  if (select count(*) from bookings where shopper_id = p_shopper and status = 'pending_payment') >= 3 then
    raise exception 'TOO_MANY_UNPAID';
  end if;

  select * into l from listings where id = p_listing;
  select * into s from shops where id = l.shop_id;
  if l.id is null or l.status <> 'live' or s.status <> 'live'
     or l.last_confirmed_at <= now() - interval '14 days' then
    raise exception 'UNAVAILABLE';
  end if;
  if p_mode = 'delivery' then
    if not s.delivers then raise exception 'DELIVERY_NOT_OFFERED'; end if;
    if coalesce(btrim(p_address), '') = '' then raise exception 'ADDRESS_REQUIRED'; end if;
  end if;

  update listing_sizes set status = 'held'
  where listing_id = p_listing and size = p_size and status = 'available';
  if not found then raise exception 'SIZE_TAKEN'; end if;

  loop
    select string_agg(substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1), '')
      into new_code from generate_series(1, 6);
    exit when not exists (select 1 from bookings where code = new_code);
  end loop;

  insert into bookings (code, listing_id, shop_id, shopper_id, size, mode, delivery_address, price)
  values (new_code, l.id, s.id, p_shopper, p_size, p_mode,
    case when p_mode = 'delivery' then btrim(p_address) end, l.price)
  returning * into b;
  return b;
end $$;

create function record_payment(p_booking uuid, p_reference text)
returns bookings language plpgsql set search_path = public as $$
declare b bookings;
begin
  select * into b from bookings where id = p_booking for update;
  if b.id is null or b.status not in ('pending_payment', 'expired')
     or exists (select 1 from payments where booking_id = p_booking) then
    raise exception 'BAD_TRANSITION';
  end if;

  if b.status = 'expired' then
    update listing_sizes z set status = 'held' from listings l
    where z.listing_id = b.listing_id and z.size = b.size and z.status = 'available'
      and l.id = z.listing_id and l.status = 'live';
    if not found then
      insert into payments (booking_id, amount, reference, status, refund_reason)
      values (b.id, 99, p_reference, 'refund_due', 'late_payment');
      update bookings set status = 'cancelled' where id = b.id returning * into b;
      return b;
    end if;
  end if;

  insert into payments (booking_id, amount, reference) values (b.id, 99, p_reference);
  update bookings set status = 'awaiting_shop', awaiting_since = now() where id = b.id returning * into b;
  return b;
end $$;

create function apply_booking_action(p_booking uuid, p_action text)
returns bookings language plpgsql set search_path = public as $$
declare
  b bookings;
  next_status booking_status;
  piece size_status;
  pay payment_status;
  reason text;
begin
  select * into b from bookings where id = p_booking for update;
  if b.id is null then raise exception 'BAD_TRANSITION'; end if;

  if p_action = 'shop_yes' and b.status = 'awaiting_shop' then
    next_status := 'confirmed';
    update listings set last_confirmed_at = now() where id = b.listing_id;
  elsif p_action in ('shop_no', 'no_answer') and b.status = 'awaiting_shop' then
    next_status := 'not_available'; piece := 'sold'; pay := 'refund_due';
    reason := case p_action when 'shop_no' then 'not_available' else 'no_answer' end;
  elsif p_action = 'picked_up' and b.status = 'confirmed' and b.mode = 'pickup' then
    next_status := 'picked_up'; piece := 'sold';
  elsif p_action = 'delivered' and b.status = 'confirmed' and b.mode = 'delivery' then
    next_status := 'delivered'; piece := 'sold';
  elsif p_action = 'not_bought' and b.status = 'confirmed' then
    next_status := 'not_bought'; piece := 'available'; pay := 'kept';
  elsif p_action = 'no_show' and b.status = 'confirmed' and b.hold_until < now() then
    next_status := 'no_show'; piece := 'available'; pay := 'kept';
  elsif p_action = 'cancel' and b.status in ('pending_payment', 'awaiting_shop', 'confirmed') then
    next_status := 'cancelled'; piece := 'available'; pay := 'refund_due'; reason := 'cancelled';
  else
    raise exception 'BAD_TRANSITION';
  end if;

  if piece is not null then perform set_piece(b.listing_id, b.size, piece); end if;
  if pay is not null then
    update payments set status = pay, refund_reason = reason where booking_id = b.id;
  end if;

  update bookings set
    status = next_status,
    answered_at = case when b.status = 'awaiting_shop' and p_action <> 'cancel' then now() else answered_at end,
    hold_until = case when next_status = 'confirmed' then
      (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '2 days' - interval '1 second')
        at time zone 'Asia/Kolkata' else hold_until end
  where id = b.id returning * into b;
  return b;
end $$;

create function mark_refunded(p_booking uuid) returns void language plpgsql set search_path = public as $$
begin
  update payments set status = 'refunded' where booking_id = p_booking and status = 'refund_due';
  if not found then raise exception 'BAD_TRANSITION'; end if;
end $$;

create function set_size_status(p_listing uuid, p_size text, p_status size_status)
returns void language plpgsql set search_path = public as $$
begin
  if p_status = 'held' then raise exception 'BAD_TRANSITION'; end if;
  -- Lock the piece first so a booking cannot slip in between the check and the change.
  perform 1 from listing_sizes where listing_id = p_listing and size = p_size for update;
  if not found then raise exception 'UNAVAILABLE'; end if;
  if exists (select 1 from bookings where listing_id = p_listing and size = p_size
      and status in ('pending_payment', 'awaiting_shop', 'confirmed')) then
    raise exception 'OPEN_BOOKING';
  end if;
  perform set_piece(p_listing, p_size, p_status);
end $$;

create function remove_listing(p_listing uuid) returns void language plpgsql set search_path = public as $$
begin
  perform 1 from listing_sizes where listing_id = p_listing for update;
  if exists (select 1 from bookings where listing_id = p_listing
      and status in ('pending_payment', 'awaiting_shop', 'confirmed')) then
    raise exception 'OPEN_BOOKING';
  end if;
  update listings set status = 'removed', updated_at = now() where id = p_listing;
end $$;

do $$
declare f text;
begin
  foreach f in array array['set_piece(uuid,text,size_status)', 'expire_unpaid()',
    'create_booking(uuid,uuid,text,booking_mode,text)', 'record_payment(uuid,text)',
    'apply_booking_action(uuid,text)', 'mark_refunded(uuid)',
    'set_size_status(uuid,text,size_status)', 'remove_listing(uuid)'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
