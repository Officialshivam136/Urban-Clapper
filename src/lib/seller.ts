/**
 * What a signed-in shopkeeper may do. A shop belongs to whoever proves, by OTP, that they hold its WhatsApp number,
 * so shops the admin added earlier are theirs too.
 */
import 'server-only'
import { applyAction, type BookingAction, type BookingMode } from './bookings'
import type { Size } from './constants'
import { db, must } from './db'
import { saveShop, shopSchema, type Shop } from './shops'

export const ownShops = (phone: string) =>
  must<Shop[]>(db().from('shops').select('*').eq('whatsapp_number', phone).order('created_at'))

export async function ownsListing(phone: string, listingId: string) {
  const ids = (await ownShops(phone)).map(shop => shop.id)
  const { data } = await db().from('listings').select('id').eq('id', listingId).in('shop_id', ids).maybeSingle()
  return !!data
}

/** The number and the approval come from us, whatever the form says. */
async function save(values: Record<string, string>, phone: string, status: Shop['status'], id?: string) {
  const parsed = shopSchema.safeParse({ ...values, delivers: values.delivers === 'on', whatsapp_number: phone, status })
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  await saveShop(parsed.data, id)
  return {}
}

export async function registerShop(phone: string, values: Record<string, string>): Promise<{ error?: string }> {
  if ((await ownShops(phone)).length) return { error: 'This number already has a shop.' }
  return save(values, phone, 'pending')
}

export async function updateOwnShop(phone: string, id: string, values: Record<string, string>): Promise<{ error?: string }> {
  const shop = (await ownShops(phone)).find(s => s.id === id)
  if (!shop) return { error: 'This is not your shop.' }
  return save(values, phone, shop.status, id)
}

export type ShopBooking = {
  id: string
  code: string
  status: 'awaiting_shop' | 'confirmed'
  size: Size
  mode: BookingMode
  price: number
  delivery_address: string | null
  hold_until: string | null
  title: string
}

/** Paid bookings still open. The shopper's name and number stay with the admin. */
export async function shopBookings(phone: string): Promise<ShopBooking[]> {
  const ids = (await ownShops(phone)).map(shop => shop.id)
  const rows = await must<(Omit<ShopBooking, 'title'> & { listings: { title: string } })[]>(
    db().from('bookings').select('id, code, status, size, mode, price, delivery_address, hold_until, listings(title)')
      .in('shop_id', ids).in('status', ['awaiting_shop', 'confirmed']).order('created_at'),
  )
  // The address is only needed once the shop has agreed to the order.
  return rows.map(({ listings, ...row }) => ({
    ...row, title: listings.title, delivery_address: row.status === 'confirmed' ? row.delivery_address : null,
  }))
}

const SHOP_ACTIONS = ['shop_yes', 'shop_no', 'picked_up', 'delivered', 'not_bought', 'no_show'] as const
export type ShopAction = (typeof SHOP_ACTIONS)[number]

export async function actOnBooking(phone: string, bookingId: string, action: BookingAction) {
  const mine = (await shopBookings(phone)).some(b => b.id === bookingId)
  if (!mine || !(SHOP_ACTIONS as readonly string[]).includes(action)) throw new Error('NOT_YOURS')
  await applyAction(bookingId, action)
}

/** The last 30 days, and the shop's share of the booking money not yet and already paid out. */
export async function shopStats(phone: string) {
  const ids = (await ownShops(phone)).map(shop => shop.id)
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString()
  const count = async (table: string, filter: (q: ReturnType<typeof head>) => ReturnType<typeof head>) => {
    const { count: n, error } = await filter(head(table))
    if (error) throw new Error(error.message)
    return n ?? 0
  }
  const head = (table: string) => db().from(table).select('*', { count: 'exact', head: true }).in('shop_id', ids).gt('created_at', since)
  const [views, bookings, sales, money] = await Promise.all([
    count('events', q => q.eq('type', 'listing_view')),
    count('bookings', q => q.not('status', 'in', '(pending_payment,expired)')),
    count('bookings', q => q.in('status', ['picked_up', 'delivered'])),
    must<{ payments: { amount: number; commission: number; shop_paid_out_at: string | null } }[]>(
      db().from('bookings').select('payments!inner(amount, commission, shop_paid_out_at, status)')
        .in('shop_id', ids).in('status', ['picked_up', 'delivered', 'not_bought', 'no_show'])
        .in('payments.status', ['paid', 'kept']),
    ),
  ])
  const sum = (paidOut: boolean) => money
    .filter(m => !!m.payments.shop_paid_out_at === paidOut)
    .reduce((total, m) => total + m.payments.amount - m.payments.commission, 0)
  return { views, bookings, sales, owed: sum(false), paid: sum(true) }
}
