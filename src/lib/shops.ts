import 'server-only'
import { z } from 'zod'
import { db, must } from './db'
import { normalizeIndianPhone } from './phone'

const text = (label: string) => z.string().trim().min(1, `Enter the ${label}.`)
const coordinate = (label: string, limit: number) =>
  z.string().trim().min(1, `Enter the ${label}.`).transform(Number)
    .pipe(z.number(`The ${label} must be a number.`).min(-limit).max(limit))

export const shopSchema = z
  .object({
    name: text('shop name'),
    owner_name: text('owner name'),
    whatsapp_number: z.string().transform((value, ctx) => {
      const phone = normalizeIndianPhone(value)
      if (!phone) ctx.addIssue({ code: 'custom', message: 'Enter a 10-digit WhatsApp number.' })
      return phone ?? z.NEVER
    }),
    address: text('address'),
    lat: coordinate('latitude', 90),
    lng: coordinate('longitude', 180),
    hours: z.string().trim(),
    delivers: z.boolean(),
    delivery_radius_km: z.string().trim().transform(v => (v ? Number(v) : null)),
    status: z.enum(['pending', 'live', 'paused']),
  })
  .refine(s => !s.delivers || (s.delivery_radius_km ?? 0) > 0, {
    message: 'Enter how far the shop delivers, in km.',
    path: ['delivery_radius_km'],
  })

export type ShopInput = z.output<typeof shopSchema>
export type Shop = ShopInput & { id: string; created_at: string }

export const saveShop = (input: ShopInput, id?: string) =>
  must<Shop>(
    (id ? db().from('shops').update(input).eq('id', id) : db().from('shops').insert(input)).select().single(),
  )

export const setShopStatus = (id: string, status: Shop['status']) =>
  must<Shop>(db().from('shops').update({ status }).eq('id', id).select().single())

export const listShops = () => must<Shop[]>(db().from('shops').select('*').order('name'))

export async function getShop(id: string): Promise<Shop | null> {
  const { data } = await db().from('shops').select('*').eq('id', id).maybeSingle()
  return data
}
