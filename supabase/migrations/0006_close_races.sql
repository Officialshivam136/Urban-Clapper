-- Booking and removing a piece at the same moment could leave a booking on a removed piece,
-- and money for a cancelled booking could not be recorded.
create or replace function create_booking(p_shopper uuid, p_listing uuid, p_size text, p_mode booking_mode, p_address text)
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

  -- Holding the size may have waited for the admin to remove or edit the piece. Read it again.
  select * into l from listings where id = p_listing;
  if l.status <> 'live' then raise exception 'UNAVAILABLE'; end if;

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

create or replace function record_payment(p_booking uuid, p_reference text)
returns bookings language plpgsql set search_path = public as $$
declare b bookings; held boolean;
begin
  select * into b from bookings where id = p_booking for update;
  if b.id is null or b.status not in ('pending_payment', 'expired', 'cancelled')
     or exists (select 1 from payments where booking_id = p_booking) then
    raise exception 'BAD_TRANSITION';
  end if;

  -- Money for a cancelled booking is recorded so that it is sent back.
  if b.status = 'cancelled' then
    insert into payments (booking_id, amount, reference, status, refund_reason)
    values (b.id, 99, p_reference, 'refund_due', 'cancelled');
    return b;
  end if;

  if b.status = 'expired' then
    update listing_sizes z set status = 'held' from listings l
    where z.listing_id = b.listing_id and z.size = b.size and z.status = 'available'
      and l.id = z.listing_id and l.status = 'live';
    held := found;
    -- The same wait as in create_booking: the piece may have just been removed.
    if held and (select status from listings where id = b.listing_id) <> 'live' then
      perform set_piece(b.listing_id, b.size, 'available');
      insert into payments (booking_id, amount, reference, status, refund_reason)
      values (b.id, 99, p_reference, 'refund_due', 'late_payment');
      update bookings set status = 'cancelled' where id = b.id returning * into b;
      return b;
    end if;
    if not held then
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
