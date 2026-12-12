// Adds made-up shops and pieces to the LOCAL database. Run: npm run seed-sample
// To place the shops around a point: npx tsx scripts/seed-sample.ts <latitude> <longitude>
import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { isLocalSupabase } from './local-only'

config({ path: '.env.local', quiet: true })

type Piece = [photo: string, title: string, category: string, audience: string, colour: string, price: number, sizes: string[]]
type Shop = { name: string; owner: string; phone: string; address: string; hours: string; lat: number; lng: number; radius?: number; pieces: Piece[] }

const adult = ['S', 'M', 'L', 'XL']
const kids = ['4-5Y', '6-7Y', '8-9Y']

const SHOPS: Shop[] = [
  { name: 'Sharma Garments', owner: 'R. Sharma', phone: '+919999900010', address: '14 Main Market', hours: '10am to 9pm', lat: 26.8512, lng: 80.9462, pieces: [
    ['mens-striped-sweater', 'Black striped knit sweater', 'winter_wear', 'men', 'black', 849, adult],
    ['mens-cable-sweater', 'Charcoal cable-knit sweater', 'winter_wear', 'men', 'grey', 999, ['M', 'L', 'XL']],
    ['mens-grey-tee', 'Grey and cream full-sleeve tee', 'summer_wear', 'men', 'grey', 449, adult],
    ['mens-ash-hoodie', 'Ash grey pullover hoodie', 'winter_wear', 'men', 'grey', 899, ['M', 'L']],
  ] },
  { name: 'Meena Saree Sadan', owner: 'Meena Devi', phone: '+919999900011', address: '3 Cloth Lane', hours: '11am to 8pm', lat: 26.8449, lng: 80.9521, radius: 4, pieces: [
    ['womens-green-saree', 'Bottle green silk-blend saree', 'ethnic', 'women', 'green', 1899, ['FREE']],
    ['womens-blue-saree', 'Peacock blue saree with yellow border', 'ethnic', 'women', 'blue', 1499, ['FREE']],
    ['womens-ivory-saree', 'Ivory sheer party saree', 'ethnic', 'women', 'white', 2299, ['FREE']],
  ] },
  { name: 'Royal Kurta House', owner: 'Imran Khan', phone: '+919999900012', address: '27 Station Road', hours: '10am to 8:30pm', lat: 26.8391, lng: 80.9378, pieces: [
    ['mens-blue-pathani', 'Royal blue pathani suit', 'ethnic', 'men', 'blue', 1299, ['M', 'L', 'XL', 'XXL']],
    ['mens-white-kurta', 'Cream long kurta', 'ethnic', 'men', 'beige', 799, adult],
  ] },
  { name: 'Denim Adda', owner: 'Vikas Verma', phone: '+919999900013', address: '8 College Gate Market', hours: '11am to 10pm', lat: 26.8578, lng: 80.9391, pieces: [
    ['mens-denim-jacket', 'Dark wash denim jacket', 'winter_wear', 'men', 'blue', 1399, adult],
    ['mens-washed-denim', 'Faded denim trucker jacket', 'winter_wear', 'men', 'blue', 1199, ['M', 'L', 'XL']],
    ['womens-denim-jacket', 'Light blue denim jacket', 'winter_wear', 'women', 'blue', 1099, ['XS', 'S', 'M']],
    ['mens-grey-hoodie', 'Heather grey hoodie', 'winter_wear', 'men', 'grey', 949, adult],
  ] },
  { name: 'Little Stars & Style', owner: 'Priya Gupta', phone: '+919999900014', address: '52 Sector Market', hours: '10:30am to 9pm', lat: 26.8336, lng: 80.9544, radius: 5, pieces: [
    ['kids-printed-jacket', 'Kids printed puffer jacket', 'winter_wear', 'kids', 'navy', 699, kids],
    ['kids-black-puffer', 'Kids black zip jacket', 'winter_wear', 'kids', 'black', 749, kids],
    ['kids-red-fleece', 'Kids red fleece jacket', 'winter_wear', 'kids', 'red', 599, kids],
    ['womens-yellow-dress', 'Sunflower yellow sundress', 'summer_wear', 'women', 'yellow', 899, ['S', 'M', 'L']],
    ['womens-floral-dress', 'Pink floral midi dress', 'summer_wear', 'women', 'pink', 999, ['XS', 'S', 'M', 'L']],
    ['womens-striped-maxi', 'Striped strapless maxi dress', 'summer_wear', 'women', 'multicolour', 1149, ['S', 'M']],
  ] },
]

function check<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message)
  return data as NonNullable<T>
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!isLocalSupabase(url)) throw new Error('Sample data is for a local database only.')
  const db = createClient(url!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
  let added = 0

  const [lat, lng] = process.argv.slice(2).map(Number)
  const around = Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : undefined

  for (const s of SHOPS) {
    // Keep each shop's offset from the sample market when moving it.
    const at = around ? { lat: around.lat + (s.lat - 26.8467), lng: around.lng + (s.lng - 80.9462) } : { lat: s.lat, lng: s.lng }
    const found = await db.from('shops').select('id').eq('whatsapp_number', s.phone).limit(1)
    if (found.error) throw new Error(found.error.message)
    let shop: { id: string } | undefined = found.data[0]
    shop ??= check(await db.from('shops').insert({
      name: s.name, owner_name: s.owner, whatsapp_number: s.phone, address: s.address, hours: s.hours,
      ...at, status: 'live', delivers: !!s.radius, delivery_radius_km: s.radius ?? null,
    }).select('id').single())
    if (around) check(await db.from('shops').update(at).eq('id', shop.id).select())

    for (const [photo, title, category, audience, colour, price, sizes] of s.pieces) {
      const existing = check(await db.from('listings').select('id').eq('shop_id', shop.id).eq('title', title))
      if (existing.length) continue
      const path = `${randomUUID()}.jpg`
      const bytes = await readFile(join('scripts/sample-data/photos', `${photo}.jpg`))
      check(await db.storage.from('listing-photos').upload(path, bytes, { contentType: 'image/jpeg' }))
      const listing = check(await db.from('listings').insert({ shop_id: shop.id, title, category, audience, colour, price, status: 'live' }).select('id').single())
      check(await db.from('listing_sizes').insert(sizes.map(size => ({ listing_id: listing.id, size }))).select())
      check(await db.from('listing_images').insert({ listing_id: listing.id, storage_path: path }).select())
      added++
    }
  }
  console.log(`Sample data ready: ${SHOPS.length} shops, ${added} pieces added.`)
}

main().catch(error => {
  console.error(error.message)
  process.exit(1)
})
