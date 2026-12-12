'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import type { PhotoState } from '@/components/new-listing'
import { draftListing } from '@/lib/ai/draft-listing'
import { requireAdmin } from '@/lib/auth'
import { BookingError, removeListing, setSizeStatus } from '@/lib/bookings'
import type { Size } from '@/lib/constants'
import { confirmShopListings } from '@/lib/dashboard'
import { PLAN_FULL, editSchema, isPlanFull, listingSchema, publishListing, updateListing, uploadPhoto } from '@/lib/listings'


export async function readPhoto(form: FormData): Promise<PhotoState> {
  await requireAdmin()
  const file = form.get('photo')
  if (!(file instanceof File) || file.size === 0) return { error: 'Choose a photo.' }
  const bytes = new Uint8Array(await file.arrayBuffer())
  let imagePath: string
  try {
    imagePath = await uploadPhoto(bytes)
  } catch (error) {
    return { error: (error as Error).message }
  }
  const draft = await draftListing({ base64: Buffer.from(bytes).toString('base64'), mediaType: 'image/jpeg' })
  return { imagePath, draft }
}

export async function publishAction(_prev: { error?: string }, form: FormData) {
  await requireAdmin()
  const parsed = listingSchema.safeParse({ ...Object.fromEntries(form), sizes: form.getAll('sizes') })
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  try {
    await publishListing(parsed.data)
  } catch (error) {
    if (isPlanFull(error)) return { error: PLAN_FULL }
    throw error
  }
  revalidatePath('/admin/listings')
  redirect('/admin/listings')
}

const back = (message?: string): never =>
  redirect(message ? `/admin/listings?message=${encodeURIComponent(message)}` : '/admin/listings')

async function stockChange(change: () => Promise<unknown>) {
  try {
    await change()
  } catch (error) {
    if (error instanceof BookingError && error.code === 'OPEN_BOOKING') back('This piece has an open booking.')
    throw error
  }
  revalidatePath('/admin/listings')
  back()
}

export async function sizeAction(listingId: string, size: Size, status: 'available' | 'sold') {
  await requireAdmin()
  await stockChange(() => setSizeStatus(listingId, size, status))
}

export async function removeAction(listingId: string) {
  await requireAdmin()
  await stockChange(() => removeListing(listingId))
}

export async function editAction(listingId: string, form: FormData) {
  await requireAdmin()
  const parsed = editSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) back(parsed.error.issues[0].message)
  try {
    await updateListing(listingId, Object.fromEntries(form) as Parameters<typeof updateListing>[1])
  } catch (error) {
    if (error instanceof BookingError && error.code === 'OPEN_BOOKING') back('This piece has an open booking. Edit it once the booking closes.')
    throw error
  }
  revalidatePath('/admin/listings')
  back('Saved.')
}

export async function stillHereAction(shopId: string) {
  await requireAdmin()
  await confirmShopListings(shopId)
  revalidatePath('/admin/listings')
  back('Marked as still in the shop.')
}
