import { distanceKm, type Point } from './browse'
import { MAX_RADIUS_KM } from './constants'

export const LOCATION_COOKIE = 'uc_loc'
/** A shopper moves, so a stored location is asked for again after an hour. */
export const LOCATION_SECONDS = 60 * 60

export const formatLocation = (p: Point) => `${p.lat},${p.lng}`

export function parseLocation(value: string | undefined): Point | null {
  const parts = value?.split(',') ?? []
  if (parts.length !== 2 || parts.some(p => !p.trim())) return null
  const [lat, lng] = parts.map(Number)
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null
}

/** Pieces are shown to, and can be booked by, shoppers this close to the shop. */
export const isNearby = (shopper: Point, shop: Point) => distanceKm(shopper, shop) <= MAX_RADIUS_KM
