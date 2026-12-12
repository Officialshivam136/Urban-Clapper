'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { activatePlan, savePlan } from '@/lib/plans'

const whole = z.coerce.number().int()
const planSchema = z.object({
  price_monthly: whole.min(0).max(100_000),
  piece_limit: whole.min(1).max(10_000),
  commission_percent: whole.min(0).max(100),
})
const activation = z.object({
  plan: z.enum(['free', 'pro']),
  months: whole.min(1).max(24),
  amount: whole.min(0).max(1_000_000),
  reference: z.string().trim().min(3),
})

export async function savePlanAction(id: 'free' | 'pro', form: FormData) {
  await requireAdmin()
  const parsed = planSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) redirect('/admin/plans?message=invalid')
  await savePlan(id, parsed.data)
  revalidatePath('/admin/plans')
  redirect('/admin/plans?message=saved')
}

export async function activatePlanAction(shopId: string, form: FormData) {
  await requireAdmin()
  const back = (message: string): never => redirect(`/admin/shops/${shopId}?message=${message}`)
  const parsed = activation.safeParse(Object.fromEntries(form))
  if (!parsed.success) back('invalid')
  try {
    await activatePlan({ shopId, ...parsed.data! })
  } catch {
    back('used')
  }
  revalidatePath(`/admin/shops/${shopId}`)
  back('activated')
}
