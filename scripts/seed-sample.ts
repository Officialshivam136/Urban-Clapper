// Adds made-up shops and pieces to the LOCAL database. Run: npm run seed-sample
// To place the shops around a point: npx tsx scripts/seed-sample.ts <latitude> <longitude>
import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Audience, ItemType } from '../src/lib/taxonomy'
import { isLocalSupabase } from './local-only'

config({ path: '.env.local', quiet: true })

type Piece = [photo: string, title: string, type: ItemType, audience: Audience, colour: string, price: number, sizes: readonly string[], fabric: string | null, occasion: string]
type Shop = { name: string; owner: string; phone: string; address: string; hours: string; lat: number; lng: number; radius?: number; pieces: Piece[] }

const adult = ['S', 'M', 'L', 'XL']
const kids = ['4-5Y', '6-7Y', '8-9Y']
const free = ['FREE']

const SHOPS: Shop[] = [
  { name: 'Sharma Garments', owner: 'R. Sharma', phone: '+919999900010', address: '14 Main Market', hours: '10am to 9pm', lat: 26.8512, lng: 80.9462, pieces: [
    ['mens-striped-sweater', 'Black striped knit sweater', 'sweater', 'men', 'black', 849, adult, 'wool', 'casual'],
    ['mens-cable-sweater', 'Charcoal cable-knit sweater', 'sweater', 'men', 'grey', 999, ['M', 'L', 'XL'], 'wool', 'casual'],
    ['mens-grey-tee', 'Grey and cream full-sleeve tee', 'tshirt', 'men', 'grey', 449, adult, 'cotton', 'casual'],
    ['mens-ash-hoodie', 'Ash grey pullover hoodie', 'hoodie', 'men', 'grey', 899, ['M', 'L'], 'cotton', 'sports'],
    ['mens-white-shirt', 'Formal cotton shirt', 'shirt', 'men', 'grey', 699, adult, 'cotton', 'formal'],
    ['mens-check-shirt', 'Yellow check flannel shirt', 'shirt', 'men', 'yellow', 599, ['M', 'L', 'XL'], 'cotton', 'casual'],
  ] },
  { name: 'Meena Saree Sadan', owner: 'Meena Devi', phone: '+919999900011', address: '3 Cloth Lane', hours: '11am to 8pm', lat: 26.8449, lng: 80.9521, radius: 4, pieces: [
    ['womens-green-saree', 'Bottle green silk-blend saree', 'saree', 'women', 'green', 1899, free, 'silk', 'wedding'],
    ['womens-blue-saree', 'Peacock blue saree with yellow border', 'saree', 'women', 'blue', 1499, free, 'silk', 'festive'],
    ['womens-ivory-saree', 'Ivory sheer party saree', 'saree', 'women', 'white', 2299, free, 'polyester', 'wedding'],
    ['womens-pink-kurta', 'Pink floral kurta with pants', 'ethnic_set', 'women', 'pink', 1199, ['S', 'M', 'L', 'XL'], 'cotton', 'festive'],
    ['womens-white-kurta', 'White block-print kurta set', 'kurta', 'women', 'white', 899, adult, 'cotton', 'casual'],
  ] },
  { name: 'Royal Kurta House', owner: 'Imran Khan', phone: '+919999900012', address: '27 Station Road', hours: '10am to 8:30pm', lat: 26.8391, lng: 80.9378, pieces: [
    ['mens-blue-pathani', 'Royal blue pathani suit', 'ethnic_set', 'men', 'blue', 1299, ['M', 'L', 'XL', 'XXL'], 'cotton', 'festive'],
    ['mens-white-kurta', 'Cream long kurta', 'kurta', 'men', 'beige', 799, adult, 'linen', 'festive'],
  ] },
  { name: 'Denim Adda', owner: 'Vikas Verma', phone: '+919999900013', address: '8 College Gate Market', hours: '11am to 10pm', lat: 26.8578, lng: 80.9391, pieces: [
    ['mens-denim-jacket', 'Dark wash denim jacket', 'jacket', 'men', 'blue', 1399, adult, 'denim', 'casual'],
    ['mens-washed-denim', 'Faded denim trucker jacket', 'jacket', 'men', 'blue', 1199, ['M', 'L', 'XL'], 'denim', 'casual'],
    ['womens-denim-jacket', 'Light blue denim jacket', 'jacket', 'women', 'blue', 1099, ['XS', 'S', 'M'], 'denim', 'casual'],
    ['mens-grey-hoodie', 'Heather grey hoodie', 'hoodie', 'men', 'grey', 949, adult, 'cotton', 'casual'],
    ['mens-blue-jeans', 'Slim fit blue jeans', 'jeans', 'men', 'blue', 999, ['30', '32', '34', '36'], 'denim', 'casual'],
    ['womens-jeans', 'Straight fit washed jeans', 'jeans', 'women', 'blue', 899, ['26', '28', '30', '32'], 'denim', 'casual'],
    ['mens-chinos', 'Khaki jogger chinos', 'trousers', 'men', 'brown', 799, ['30', '32', '34'], 'cotton', 'casual'],
  ] },
  { name: 'Little Stars & Style', owner: 'Priya Gupta', phone: '+919999900014', address: '52 Sector Market', hours: '10:30am to 9pm', lat: 26.8336, lng: 80.9544, radius: 5, pieces: [
    ['kids-printed-jacket', 'Kids printed puffer jacket', 'jacket', 'kids', 'navy', 699, kids, 'polyester', 'casual'],
    ['kids-black-puffer', 'Kids black zip jacket', 'jacket', 'kids', 'black', 749, kids, 'polyester', 'casual'],
    ['kids-red-fleece', 'Kids red fleece jacket', 'jacket', 'kids', 'red', 599, kids, 'polyester', 'casual'],
    ['womens-yellow-dress', 'Sunflower yellow sundress', 'dress', 'women', 'yellow', 899, ['S', 'M', 'L'], 'cotton', 'casual'],
    ['womens-floral-dress', 'Pink floral midi dress', 'dress', 'women', 'pink', 999, ['XS', 'S', 'M', 'L'], 'polyester', 'festive'],
    ['womens-striped-maxi', 'Striped strapless maxi dress', 'dress', 'women', 'multicolour', 1149, ['S', 'M'], 'cotton', 'casual'],
  ] },
  { name: 'Walk Well Footwear', owner: 'S. Ansari', phone: '+919999900015', address: '21 Shoe Market', hours: '10am to 9pm', lat: 26.8495, lng: 80.9505, radius: 3, pieces: [
    ['mens-white-sneakers', 'White leather sneakers', 'sneakers', 'men', 'white', 1299, ['UK7', 'UK8', 'UK9', 'UK10'], 'leather', 'casual'],
    ['womens-sneakers', 'White low-top sneakers', 'sneakers', 'women', 'white', 1199, ['UK4', 'UK5', 'UK6'], 'leather', 'sports'],
    ['kids-sneakers', 'Kids colour-block sneakers', 'sneakers', 'kids', 'multicolour', 649, ['K8', 'K10', 'K12', 'UK1'], 'polyester', 'sports'],
    ['mens-brown-shoes', 'Brown leather lace-up shoes', 'formal_shoes', 'men', 'brown', 1599, ['UK7', 'UK8', 'UK9'], 'leather', 'formal'],
    ['mens-slides', 'Two-strap comfort slides', 'sandals', 'men', 'beige', 499, ['UK7', 'UK8', 'UK9', 'UK10'], 'leather', 'casual'],
    ['womens-wedges', 'Maroon cross-strap wedges', 'sandals', 'women', 'maroon', 799, ['UK4', 'UK5', 'UK6', 'UK7'], 'leather', 'casual'],
    ['womens-floral-pumps', 'Blue floral pumps', 'heels', 'women', 'blue', 1099, ['UK4', 'UK5', 'UK6'], 'polyester', 'wedding'],
  ] },
  { name: 'City Style Corner', owner: 'Neha Jain', phone: '+919999900016', address: '5 Clock Tower Road', hours: '11am to 9pm', lat: 26.8423, lng: 80.9433, pieces: [
    ['womens-satchel', 'Brown leather satchel bag', 'bag', 'women', 'brown', 1699, free, 'leather', 'casual'],
    ['mens-watch', 'Chronograph watch, brown strap', 'watch', 'men', 'brown', 2499, free, 'metal', 'formal'],
    ['sunglasses', 'Black square sunglasses', 'sunglasses', 'men', 'black', 399, free, 'other', 'casual'],
    ['womens-earrings', 'Silver and gold jhumkas', 'jewellery', 'women', 'grey', 349, free, 'metal', 'wedding'],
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

    for (const [photo, title, item_type, audience, colour, price, sizes, fabric, occasion] of s.pieces) {
      const existing = check(await db.from('listings').select('id').eq('shop_id', shop.id).eq('title', title))
      if (existing.length) continue
      const path = `${randomUUID()}.jpg`
      const bytes = await readFile(join('scripts/sample-data/photos', `${photo}.jpg`))
      check(await db.storage.from('listing-photos').upload(path, bytes, { contentType: 'image/jpeg' }))
      const listing = check(await db.from('listings').insert({
        shop_id: shop.id, title, item_type, audience, colour, price, fabric, occasion, status: 'live',
        // Most sample pieces are a month old, so "New this week" picks out only some.
        created_at: new Date(Date.now() - (added % 4 === 0 ? 1 : 30) * 86_400_000).toISOString(),
      }).select('id').single())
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
