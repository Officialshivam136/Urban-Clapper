'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import type { PhotoState } from '@/components/new-listing'
import type { ShopFormState } from '@/components/shop-form'
import { draftListing } from '@/lib/ai/draft-listing'
import { requireShopper } from '@/lib/auth'
import { BookingError, removeListing, setSizeStatus } from '@/lib/bookings'
import type { Size } from '@/lib/constants'
import { confirmShopListings } from '@/lib/dashboard'
import { PLAN_FULL, editSchema, isPlanFull, listingSchema, publishListing, updateListing, uploadPhoto } from '@/lib/listings'
import { actOnBooking, ownShops, ownsListing, registerShop, updateOwnShop, type ShopAction } from '@/lib/seller'
import { sessionClient } from '@/lib/supabase-server'

const seller = async () => (await requireShopper('/seller')).phone

// Each action checks ownership itself: the ids come from the browser.
const back = (message?: string): never => redirect(message ? `/seller?message=${message}` : '/seller')

const formValues = (form: FormData) =>
  Object.fromEntries([...form].filter(([k]) => !k.startsWith('$')).map(([k, v]) => [k, String(v)]))

export async function registerShopAction(_prev: ShopFormState, form: FormData): Promise<ShopFormState> {
  const values = formValues(form)
  const { error } = await registerShop(await seller(), values)
  if (error) return { error, values }
  return back('registered')
}

export async function saveOwnShopAction(_prev: ShopFormState, form: FormData): Promise<ShopFormState> {
  const values = formValues(form)
  const { error } = await updateOwnShop(await seller(), values.id, values)
  if (error) return { error, values }
  return back('saved')
}

export async function readPhoto(form: FormData): Promise<PhotoState> {
  const shops = await ownShops(await seller())
  if (!shops.length) return { error: 'Register your shop first.' }
  const file = form.get('photo')
  if (!(file instanceof File) || file.size === 0) return { error: 'Choose a photo.' }
  const bytes = new Uint8Array(await file.arrayBuffer())
  let imagePath: string
  try {
    imagePath = await uploadPhoto(bytes)
  } catch (error) {
    return { error: (error as Error).message }
  }
  // Reading a photo costs money, so only approved shops get it.
  const draft = shops.some(s => s.status === 'live')
    ? await draftListing({ base64: Buffer.from(bytes).toString('base64'), mediaType: 'image/jpeg' })
    : null
  return { imagePath, draft }
}

export async function publishAction(_prev: { error?: string }, form: FormData) {
  const shops = await ownShops(await seller())
  const parsed = listingSchema.safeParse({ ...Object.fromEntries(form), sizes: form.getAll('sizes') })
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  if (!shops.some(s => s.id === parsed.data.shopId)) return { error: 'This is not your shop.' }
  try {
    await publishListing(parsed.data)
  } catch (error) {
    if (isPlanFull(error)) return { error: PLAN_FULL }
    throw error
  }
  revalidatePath('/seller')
  return back('added')
}

async function stockChange(listingId: string, change: () => Promise<unknown>, done?: string) {
  if (!(await ownsListing(await seller(), listingId))) back()
  try {
    await change()
  } catch (error) {
    if (error instanceof BookingError && error.code === 'OPEN_BOOKING') back('booked')
    throw error
  }
  revalidatePath('/seller')
  back(done)
}

export async function sizeAction(listingId: string, size: Size, status: 'available' | 'sold') {
  await stockChange(listingId, () => setSizeStatus(listingId, size, status))
}

export async function removeAction(listingId: string) {
  await stockChange(listingId, () => removeListing(listingId))
}

export async function editAction(listingId: string, form: FormData) {
  const values = Object.fromEntries(form)
  if (!editSchema.safeParse(values).success) back('invalid')
  await stockChange(listingId, () => updateListing(listingId, values as Parameters<typeof updateListing>[1]), 'saved')
}

export async function stillHereAction() {
  for (const shop of await ownShops(await seller())) await confirmShopListings(shop.id)
  revalidatePath('/seller')
  back('confirmed')
}

export async function signOutAction() {
  await (await sessionClient()).auth.signOut()
  redirect('/')
}

export async function bookingAction(bookingId: string, action: ShopAction) {
  const phone = await seller()
  try {
    await actOnBooking(phone, bookingId, action)
  } catch (error) {
    // Already answered from another screen, or the hold has not run out yet.
    if (error instanceof BookingError && error.code === 'BAD_TRANSITION') back('stale')
    throw error
  }
  revalidatePath('/seller')
  back('answered')
}
