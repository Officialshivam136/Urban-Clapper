export type MetricRows = {
  shops: { id: string; status: string }[]
  listings: { shop_id: string; status: string; created_at: string }[]
  bookings: { id: string; shopper_id: string; status: string; created_at: string; awaiting_since: string | null; answered_at: string | null; hold_until: string | null }[]
  payments: { booking_id: string; status: string; refund_reason: string | null }[]
  events: { type: string; created_at: string }[]
}

const ratio = (part: number, whole: number) => (whole ? part / whole : null)

/** Pilot numbers over the last 7 days (live shops and repeat shoppers are totals). */
export function computeMetrics(rows: MetricRows, now: Date) {
  const since = now.getTime() - 7 * 86_400_000
  const recent = <T extends { created_at: string }>(list: T[]) => list.filter(x => Date.parse(x.created_at) >= since)

  const live = rows.shops.filter(s => s.status === 'live')
  const published = recent(rows.listings).filter(l => l.status !== 'draft')
  const bookings = recent(rows.bookings)
  const paidIds = new Set(rows.payments.map(p => p.booking_id))
  const paid = bookings.filter(b => paidIds.has(b.id))
  const recentIds = new Set(bookings.map(b => b.id))

  // A hold time is set only when the shop said yes; not_available covers no and no answer.
  const answered = bookings.filter(b => b.answered_at && b.awaiting_since)
  const yes = answered.filter(b => b.hold_until).length
  const refused = answered.filter(b => b.status === 'not_available').length
  const minutes = answered.reduce((sum, b) => sum + (Date.parse(b.answered_at!) - Date.parse(b.awaiting_since!)) / 60_000, 0)

  const refundsByReason: Record<string, number> = {}
  for (const p of rows.payments) {
    if (p.refund_reason && recentIds.has(p.booking_id)) refundsByReason[p.refund_reason] = (refundsByReason[p.refund_reason] ?? 0) + 1
  }
  const paidPerShopper = new Map<string, number>()
  for (const b of rows.bookings) {
    if (paidIds.has(b.id)) paidPerShopper.set(b.shopper_id, (paidPerShopper.get(b.shopper_id) ?? 0) + 1)
  }

  return {
    shopsLive: live.length,
    shopsActiveThisWeek: new Set(published.map(l => l.shop_id)).size,
    newListingsPerShop: ratio(published.length, live.length),
    searches: recent(rows.events).filter(e => e.type === 'search').length,
    views: recent(rows.events).filter(e => e.type === 'listing_view').length,
    bookings: bookings.length,
    confirmationRate: ratio(yes, yes + refused),
    avgMinutesToAnswer: ratio(Math.round(minutes), answered.length),
    bookingToSaleRate: ratio(paid.filter(b => b.status === 'picked_up' || b.status === 'delivered').length, paid.length),
    refundsByReason,
    repeatShoppers: [...paidPerShopper.values()].filter(n => n >= 2).length,
  }
}
