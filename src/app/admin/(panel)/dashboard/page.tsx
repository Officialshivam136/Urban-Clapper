import { requireAdmin } from '@/lib/auth'
import { loadMetricRows } from '@/lib/dashboard'
import { computeMetrics } from '@/lib/metrics'

const percent = (v: number | null) => (v === null ? '-' : `${Math.round(v * 100)}%`)
const number = (v: number | null) => (v === null ? '-' : String(Math.round(v * 10) / 10))

export default async function DashboardPage() {
  await requireAdmin()
  const m = computeMetrics(await loadMetricRows(), new Date())
  const refunds = Object.entries(m.refundsByReason).map(([k, n]) => `${k.replace('_', ' ')} ${n}`).join(', ')
  const groups: [string, [string, string][]][] = [
    ['Shops', [
      ['Live shops', number(m.shopsLive)],
      ['Shops that added a piece', number(m.shopsActiveThisWeek)],
      ['New pieces per live shop', number(m.newListingsPerShop)],
    ]],
    ['Shoppers', [
      ['Searches', number(m.searches)],
      ['Pieces viewed', number(m.views)],
      ['Bookings', number(m.bookings)],
      ['Shoppers who paid twice or more, ever', number(m.repeatShoppers)],
    ]],
    ['Bookings', [
      ['Shop confirmation rate', percent(m.confirmationRate)],
      ['Minutes for a shop to answer', number(m.avgMinutesToAnswer)],
      ['Paid bookings that became a sale', percent(m.bookingToSaleRate)],
      ['Refunds', refunds || 'None'],
    ]],
  ]
  return (
    <>
      <h1>Numbers, last 7 days</h1>
      {groups.map(([title, rows]) => (
        <section key={title} className="panel">
          <h2 className="mb-2">{title}</h2>
          <dl className="divide-y divide-line">
            {rows.map(([name, value]) => (
              <div key={name} className="flex justify-between gap-4 py-2">
                <dt>{name}</dt>
                <dd className="text-right font-display font-bold">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </>
  )
}
