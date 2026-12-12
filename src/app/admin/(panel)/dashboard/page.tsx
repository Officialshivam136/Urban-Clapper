import { Icon, type IconName } from '@/components/art'
import { PageHead } from '@/components/page-head'
import { requireAdmin } from '@/lib/auth'
import { loadMetricRows } from '@/lib/dashboard'
import { computeMetrics } from '@/lib/metrics'

const number = (v: number | null) => (v === null ? '-' : String(Math.round(v * 10) / 10))

function Tiles({ title, icon, tiles }: { title: string; icon: IconName; tiles: [string, number | null][] }) {
  return (
    <section className="space-y-2">
      <h2 className="flex items-center gap-2"><Icon name={icon} />{title}</h2>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {tiles.map(([name, value], i) => (
          <div key={name} className="panel rise flex flex-col-reverse justify-end" style={{ '--i': i } as React.CSSProperties}>
            <dt className="text-sm text-muted">{name}</dt>
            <dd className="font-display text-3xl font-extrabold">{number(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** A rate as a bar that fills once; "-" when there is nothing to measure yet. */
function Rate({ name, value }: { name: string; value: number | null }) {
  const percent = value === null ? 0 : Math.round(value * 100)
  return (
    <div className="space-y-1">
      <div className="flex justify-between gap-3">
        <span>{name}</span>
        <strong className="font-display">{value === null ? '-' : `${percent}%`}</strong>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <div className="grow-bar h-full rounded-full bg-rani" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

export default async function DashboardPage() {
  await requireAdmin()
  const m = computeMetrics(await loadMetricRows(), new Date())
  const refunds = Object.entries(m.refundsByReason)
  return (
    <>
      <PageHead title="Numbers" sub="Last 7 days" />
      <Tiles title="Shops" icon="shop" tiles={[
        ['Live shops', m.shopsLive], ['Shops that added a piece', m.shopsActiveThisWeek], ['New pieces per live shop', m.newListingsPerShop],
      ]} />
      <Tiles title="Shoppers" icon="search" tiles={[
        ['Searches', m.searches], ['Pieces viewed', m.views], ['Bookings', m.bookings], ['Shoppers who paid twice or more, ever', m.repeatShoppers],
      ]} />
      <section className="space-y-2">
        <h2 className="flex items-center gap-2"><Icon name="bag" />Bookings</h2>
        <div className="panel rise space-y-4">
          <Rate name="Shop confirmation rate" value={m.confirmationRate} />
          <Rate name="Paid bookings that became a sale" value={m.bookingToSaleRate} />
          <p className="flex justify-between gap-3">
            <span>Minutes for a shop to answer</span>
            <strong className="font-display">{number(m.avgMinutesToAnswer)}</strong>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-auto">Refunds</span>
            {refunds.length === 0 ? <strong className="font-display">None</strong> : refunds.map(([reason, count]) => (
              <span key={reason} className="rounded-full bg-haldi/30 px-3 text-sm font-semibold">{reason.replaceAll('_', ' ')} {count}</span>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
