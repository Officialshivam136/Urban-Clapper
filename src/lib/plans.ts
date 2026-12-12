import 'server-only'
import { db, must } from './db'

export type PlanId = 'free' | 'pro'
export type Plan = { id: PlanId; name: string; price_monthly: number; piece_limit: number; commission_percent: number }

export const listPlans = () => must<Plan[]>(db().from('plans').select('*').order('price_monthly'))

export const savePlan = (id: PlanId, values: Pick<Plan, 'price_monthly' | 'piece_limit' | 'commission_percent'>) =>
  must<Plan>(db().from('plans').update(values).eq('id', id).select().single())

/** Record the money a shop paid and switch its plan on. */
export async function activatePlan(input: { shopId: string; plan: PlanId; months: number; amount: number; reference: string }) {
  await must(db().rpc('activate_plan', {
    p_shop: input.shopId, p_plan: input.plan, p_months: input.months, p_amount: input.amount, p_reference: input.reference,
  }))
}

/** The plan in force for a shop, how long it lasts, and how many places are taken. */
export async function shopUsage(shopId: string) {
  const [plan, shop, listings] = await Promise.all([
    must<Plan>(db().rpc('shop_plan', { p_shop: shopId })),
    must<{ plan_until: string | null }>(db().from('shops').select('plan_until').eq('id', shopId).single()),
    must<{ listing_sizes: { status: string }[] }[]>(
      db().from('listings').select('listing_sizes(status)').eq('shop_id', shopId).neq('status', 'removed'),
    ),
  ])
  const used = listings.filter(l => !l.listing_sizes.length || l.listing_sizes.some(s => s.status !== 'sold')).length
  return { plan, used, until: plan.id === 'free' ? null : shop.plan_until }
}
