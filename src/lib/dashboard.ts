import 'server-only'
import { db, must } from './db'
import type { MetricRows } from './metrics'

const PAGE = 1000

/** The API returns at most 1000 rows per request, so read page by page. */
async function readAll<T>(table: string, columns: string, order: string): Promise<T[]> {
  const rows: T[] = []
  for (let from = 0; ; from += PAGE) {
    const page = await must<T[]>(db().from(table).select(columns).order(order).range(from, from + PAGE - 1))
    rows.push(...page)
    if (page.length < PAGE) return rows
  }
}

export async function loadMetricRows(): Promise<MetricRows> {
  const [shops, listings, bookings, payments, events] = await Promise.all([
    readAll<MetricRows['shops'][number]>('shops', 'id, status', 'id'),
    readAll<MetricRows['listings'][number]>('listings', 'shop_id, status, created_at', 'id'),
    readAll<MetricRows['bookings'][number]>('bookings', 'id, shopper_id, status, created_at, awaiting_since, answered_at, hold_until', 'id'),
    readAll<MetricRows['payments'][number]>('payments', 'booking_id, status, refund_reason', 'id'),
    readAll<MetricRows['events'][number]>('events', 'type, created_at', 'id'),
  ])
  return { shops, listings, bookings, payments, events }
}

/** The shop says the rest are still on the rack. */
export async function confirmShopListings(shopId: string) {
  await must(
    db().from('listings').update({ last_confirmed_at: new Date().toISOString() })
      .eq('shop_id', shopId).eq('status', 'live').select('id'),
  )
}
