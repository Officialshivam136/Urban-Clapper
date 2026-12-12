import 'server-only'
import { db, must } from './db'

export type Owed = { shopId: string; shopName: string; amount: number; bookingIds: string[] }

type Row = { id: string; shop_id: string; shops: { name: string }; payments: { amount: number; commission: number } }

/** The shop's share of each ₹99 that is finally theirs: completed, not bought, or no-show. */
export async function payoutsOwed(): Promise<Owed[]> {
  const rows = await must<Row[]>(
    db().from('bookings').select('id, shop_id, shops(name), payments!inner(amount, commission, status, shop_paid_out_at)')
      .in('status', ['picked_up', 'delivered', 'not_bought', 'no_show'])
      .in('payments.status', ['paid', 'kept'])
      .is('payments.shop_paid_out_at', null),
  )
  const owed = new Map<string, Owed>()
  for (const row of rows) {
    const entry = owed.get(row.shop_id) ?? { shopId: row.shop_id, shopName: row.shops.name, amount: 0, bookingIds: [] }
    entry.amount += row.payments.amount - row.payments.commission
    entry.bookingIds.push(row.id)
    owed.set(row.shop_id, entry)
  }
  return [...owed.values()].sort((a, b) => a.shopName.localeCompare(b.shopName))
}

export async function markPaidOut(bookingIds: string[]) {
  await must(
    db().from('payments').update({ shop_paid_out_at: new Date().toISOString() })
      .in('booking_id', bookingIds).is('shop_paid_out_at', null).select('id'),
  )
}
