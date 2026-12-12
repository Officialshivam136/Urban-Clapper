import 'server-only'
import { db } from './db'

type Ids = { shopId?: string; listingId?: string; shopperId?: string }

/** Counting must never break the page the shopper is on. */
export async function logEvent(type: 'search' | 'listing_view' | 'booking', ids: Ids = {}): Promise<void> {
  try {
    const { error } = await db().from('events')
      .insert({ type, shop_id: ids.shopId, listing_id: ids.listingId, shopper_id: ids.shopperId })
    if (error) console.error('Could not log event:', error.message)
  } catch (error) {
    console.error('Could not log event:', error)
  }
}
