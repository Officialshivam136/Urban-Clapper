import { listPlans, shopUsage } from '@/lib/plans'
import { activatePlanAction } from '../../plans/actions'

const MESSAGES: Record<string, string> = {
  activated: 'Plan switched on.',
  invalid: 'Check the months, amount and payment reference.',
  used: 'That payment reference is already recorded.',
}

export async function PlanPanel({ shopId, message }: { shopId: string; message?: string }) {
  const [usage, plans] = await Promise.all([shopUsage(shopId), listPlans()])
  const pro = plans.find(p => p.id === 'pro')!
  return (
    <div className="panel space-y-3">
      <h2>Plan</h2>
      {message && MESSAGES[message] && <p role="status" className="notice">{MESSAGES[message]}</p>}
      <p>
        {usage.plan.name}{usage.until && ` until ${new Date(usage.until).toLocaleDateString('en-IN', { dateStyle: 'medium' })}`}.{' '}
        {usage.used} of {usage.plan.piece_limit} pieces, {usage.plan.commission_percent}% commission.
      </p>
      <form action={activatePlanAction.bind(null, shopId)} className="space-y-3">
        <p className="text-sm text-muted">Fill this after the shop has paid you.</p>
        <input type="hidden" name="plan" value="pro" />
        <label className="label">Months<input className="field font-normal" name="months" inputMode="numeric" defaultValue={1} required /></label>
        <label className="label">Amount received (₹)<input className="field font-normal" name="amount" inputMode="numeric" defaultValue={pro.price_monthly} required /></label>
        <label className="label">Payment reference<input className="field font-normal" name="reference" required /></label>
        <button className="btn">Switch on {pro.name}</button>
      </form>
    </div>
  )
}
