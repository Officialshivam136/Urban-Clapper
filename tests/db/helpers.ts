import { createClient } from '@supabase/supabase-js'
import { db, must } from '@/lib/db'

export const MARKET = { lat: Number(process.env.MARKET_LAT), lng: Number(process.env.MARKET_LNG) }
/** Roughly `km` north of the market centre. */
export const north = (km: number) => ({ lat: MARKET.lat + km / 111.2, lng: MARKET.lng })

export async function resetDb() {
  for (const [table, column] of [['events', 'id'], ['payments', 'id'], ['bookings', 'id'], ['shops', 'id'], ['shoppers', 'id']]) {
    const { error } = await db().from(table).delete().not(column, 'is', null)
    if (error) throw new Error(`${table}: ${error.message}`)
  }
  const { data } = await db().auth.admin.listUsers({ perPage: 200 })
  for (const user of data.users) await db().auth.admin.deleteUser(user.id)
}

export async function seedShop(overrides: Record<string, unknown> = {}) {
  return must(db().from('shops').insert({
    name: 'Sharma Garments', owner_name: 'R. Sharma', whatsapp_number: '+919999900010',
    address: 'Main Market', hours: '10am - 9pm', status: 'live', ...MARKET, ...overrides,
  }).select().single())
}

export async function seedListing(shopId: string, options: { sizes?: Record<string, string> } & Record<string, unknown> = {}) {
  const { sizes = { M: 'available' }, ...overrides } = options
  const listing = await must(db().from('listings').insert({
    shop_id: shopId, title: 'Woollen sweater', category: 'winter_wear', audience: 'men', colour: 'maroon',
    price: 799, status: 'live', last_confirmed_at: new Date().toISOString(), ...overrides,
  }).select().single())
  await must(db().from('listing_sizes').insert(
    Object.entries(sizes).map(([size, status]) => ({ listing_id: listing.id, size, status })),
  ).select())
  return listing
}

let shopperCount = 0
export async function seedShopper() {
  const phone = `9188888${String(++shopperCount).padStart(5, '0')}`
  const { data, error } = await db().auth.admin.createUser({ phone, phone_confirm: true })
  if (error) throw error
  await must(db().from('shoppers').insert({ id: data.user.id, phone: `+${phone}`, name: 'Test Shopper' }).select())
  return data.user.id
}

export const anonClient = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  })

export const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString()
