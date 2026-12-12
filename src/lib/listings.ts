import 'server-only'
import { z } from 'zod'
import { AUDIENCES, CATEGORIES, COLOURS, SIZES, type Audience, type Category, type Colour, type Size } from './constants'
import { db, must } from './db'

const fields = {
  title: z.string().trim().min(1, 'Enter a title.').max(80, 'Keep the title under 80 characters.'),
  category: z.enum(CATEGORIES, 'Pick a category.'),
  audience: z.enum(AUDIENCES, 'Pick who it is for.'),
  colour: z.enum(COLOURS, 'Pick a colour.'),
  price: z.coerce.number('Enter a price.').int('Use whole rupees.').min(99, 'The price must be ₹99 or more.').max(1_000_000),
}
export const editSchema = z.object(fields)
export const listingSchema = z.object({
  ...fields,
  shopId: z.uuid('Pick a shop.'),
  sizes: z.array(z.enum(SIZES)).min(1, 'Pick at least one size.').transform(s => [...new Set(s)]),
  imagePath: z.string().regex(/^[0-9a-f-]{36}\.jpg$/, 'Upload the photo again.'),
})

export type ListingRow = {
  id: string
  shop_id: string
  title: string
  category: Category
  audience: Audience
  colour: Colour
  price: number
  status: 'draft' | 'live' | 'removed'
  last_confirmed_at: string
  created_at: string
}
export type AdminListing = ListingRow & {
  shops: { name: string; whatsapp_number: string }
  listing_sizes: { size: Size; status: 'available' | 'held' | 'sold' }[]
  listing_images: { storage_path: string }[]
}

export const photoUrl = (path: string) =>
  `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/listing-photos/${path}`

export async function uploadPhoto(bytes: Uint8Array): Promise<string> {
  if (!(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)) throw new Error('That file is not a JPEG photo.')
  const path = `${crypto.randomUUID()}.jpg`
  const { error } = await db().storage.from('listing-photos').upload(path, bytes, { contentType: 'image/jpeg' })
  if (error) throw new Error(error.message)
  return path
}

export async function publishListing(input: z.output<typeof listingSchema>): Promise<ListingRow> {
  const { shopId, sizes, imagePath, ...details } = input
  // Created as a draft and switched live last, so a half-saved piece is never shown.
  const listing = await must<ListingRow>(db().from('listings').insert({ ...details, shop_id: shopId }).select().single())
  await must(db().from('listing_sizes').insert(sizes.map(size => ({ listing_id: listing.id, size }))).select())
  await must(db().from('listing_images').insert({ listing_id: listing.id, storage_path: imagePath }).select())
  return must<ListingRow>(
    db().from('listings').update({ status: 'live', last_confirmed_at: new Date().toISOString() })
      .eq('id', listing.id).select().single(),
  )
}

export async function updateListing(id: string, input: z.input<typeof editSchema>) {
  const details = editSchema.parse(input)
  await must(db().from('listings').update({ ...details, updated_at: new Date().toISOString() }).eq('id', id).select())
}

export const listListings = () =>
  must<AdminListing[]>(
    db().from('listings')
      .select('*, shops(name, whatsapp_number), listing_sizes(size, status), listing_images(storage_path)')
      .neq('status', 'removed').order('created_at', { ascending: false }),
  )
