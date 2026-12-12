import { BOOKING_AMOUNT } from '@/lib/constants'
import { listPlans, shopUsage } from '@/lib/plans'
import type { Shop } from '@/lib/shops'
import { waLink } from '@/lib/whatsapp'

type Stats = { views: number; bookings: number; sales: number; owed: number; paid: number }

export async function Overview({ shops, stats }: { shops: Shop[]; stats: Stats }) {
  const [plans, usage] = await Promise.all([listPlans(), Promise.all(shops.map(s => shopUsage(s.id)))])
  const pro = plans.find(p => p.id === 'pro')!
  const support = process.env.SUPPORT_WHATSAPP
  return (
    <>
      <section className="panel space-y-2">
        <h2>Last 30 days</h2>
        <dl className="grid grid-cols-3 text-center">
          {[['Views', stats.views], ['Bookings', stats.bookings], ['Sales', stats.sales]].map(([name, value]) => (
            <div key={name}><dt className="text-sm text-muted">{name}</dt><dd className="font-display text-2xl font-bold">{value}</dd></div>
          ))}
        </dl>
        <p className="text-sm">We owe you ₹{stats.owed}. Paid to you so far: ₹{stats.paid}.</p>
      </section>
      {shops.map((shop, i) => {
        const { plan, used, until } = usage[i]
        return (
          <section key={shop.id} className="panel space-y-2">
            <h2>{plan.name} plan{shops.length > 1 && `, ${shop.name}`}</h2>
            <p className="text-sm">
              {used} of {plan.piece_limit} pieces used. From each ₹{BOOKING_AMOUNT} booking we keep {plan.commission_percent}%.
              {until && ` Paid until ${new Date(until).toLocaleDateString('en-IN', { dateStyle: 'medium' })}.`}
            </p>
            {plan.id === 'free' && (
              <>
                <p className="text-sm text-muted">{pro.name} is ₹{pro.price_monthly} a month: {pro.piece_limit} pieces, and we keep {pro.commission_percent}%.</p>
                {support && (
                  <a className="btn-quiet" target="_blank" rel="noreferrer"
                    href={waLink(support, `I want the ${pro.name} plan for ${shop.name}.`)}>Ask for {pro.name} on WhatsApp</a>
                )}
              </>
            )}
          </section>
        )
      })}
    </>
  )
}
