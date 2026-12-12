/**
 * What a signed-in shopkeeper may do. A shop belongs to whoever proves, by OTP, that they hold its WhatsApp number,
 * so shops the admin added earlier are theirs too.
 */
import 'server-only'
import { db, must } from './db'
import { saveShop, shopSchema, type Shop } from './shops'

export const ownShops = (phone: string) =>
  must<Shop[]>(db().from('shops').select('*').eq('whatsapp_number', phone).order('created_at'))

export async function ownsListing(phone: string, listingId: string) {
  const ids = (await ownShops(phone)).map(shop => shop.id)
  const { data } = await db().from('listings').select('id').eq('id', listingId).in('shop_id', ids).maybeSingle()
  return !!data
}

/** The number and the approval come from us, whatever the form says. */
async function save(values: Record<string, string>, phone: string, status: Shop['status'], id?: string) {
  const parsed = shopSchema.safeParse({ ...values, delivers: values.delivers === 'on', whatsapp_number: phone, status })
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  await saveShop(parsed.data, id)
  return {}
}

export async function registerShop(phone: string, values: Record<string, string>): Promise<{ error?: string }> {
  if ((await ownShops(phone)).length) return { error: 'This number already has a shop.' }
  return save(values, phone, 'pending')
}

export async function updateOwnShop(phone: string, id: string, values: Record<string, string>): Promise<{ error?: string }> {
  const shop = (await ownShops(phone)).find(s => s.id === id)
  if (!shop) return { error: 'This is not your shop.' }
  return save(values, phone, shop.status, id)
}
