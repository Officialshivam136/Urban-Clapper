import { PageHead } from '@/components/page-head'
import { requireAdmin } from '@/lib/auth'
import { listPlans } from '@/lib/plans'
import { savePlanAction } from './actions'

const FIELDS = [['price_monthly', 'Price a month (₹)'], ['piece_limit', 'Pieces on sale'], ['commission_percent', 'Commission on each ₹99 (%)']] as const

export default async function PlansPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  await requireAdmin()
  const [plans, { message }] = await Promise.all([listPlans(), searchParams])
  return (
    <>
      <PageHead title="Plans" sub="What shops pay. Commission is fixed on each booking when the money arrives." />
      {message === 'saved' && <p role="status" className="notice">Saved.</p>}
      {message === 'invalid' && <p role="alert" className="error">Use whole numbers. Commission is 0 to 100.</p>}
      {plans.map(plan => (
        <form key={plan.id} action={savePlanAction.bind(null, plan.id)} className="panel space-y-3">
          <h2>{plan.name}</h2>
          {FIELDS.map(([name, text]) => (
            <label key={name} className="label">{text}
              <input className="field font-normal" name={name} inputMode="numeric" required defaultValue={plan[name]} />
            </label>
          ))}
          <button className="btn">Save {plan.name}</button>
        </form>
      ))}
    </>
  )
}
