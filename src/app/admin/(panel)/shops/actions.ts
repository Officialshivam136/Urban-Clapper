'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import type { ShopFormState } from '@/components/shop-form'
import { saveShop, setShopStatus, shopSchema } from '@/lib/shops'

export async function saveShopAction(_prev: ShopFormState, form: FormData): Promise<ShopFormState> {
  await requireAdmin()
  const values = Object.fromEntries([...form].filter(([k]) => !k.startsWith('$')).map(([k, v]) => [k, String(v)]))
  const parsed = shopSchema.safeParse({ ...values, delivers: values.delivers === 'on' })
  if (!parsed.success) return { error: parsed.error.issues[0].message, values }
  await saveShop(parsed.data, values.id || undefined)
  revalidatePath('/admin/shops')
  redirect('/admin/shops')
}

export async function approveShopAction(id: string) {
  await requireAdmin()
  await setShopStatus(id, 'live')
  revalidatePath('/admin/shops')
}
