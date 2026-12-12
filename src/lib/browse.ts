import { DEFAULT_RADIUS_KM, MAX_RADIUS_KM, MIN_RADIUS_KM } from './constants'

export type RawParams = Record<string, string | string[] | undefined>
export type Point = { lat: number; lng: number }
export type SearchQuery = Point & { radiusKm: number }

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
const num = (v: string | string[] | undefined) => {
  const text = one(v)?.trim()
  const n = text ? Number(text) : NaN
  return Number.isFinite(n) ? n : undefined
}
/** The location comes from the shopper's device, never from the address bar. */
export function parseSearchParams(params: RawParams, here: Point): SearchQuery {
  return {
    lat: here.lat,
    lng: here.lng,
    radiusKm: Math.min(MAX_RADIUS_KM, Math.max(MIN_RADIUS_KM, num(params.radius) ?? DEFAULT_RADIUS_KM)),
  }
}

export function distanceKm(a: Point, b: Point) {
  const rad = (d: number) => (d * Math.PI) / 180
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2
    + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

export const formatKm = (km: number) => (km < 1 ? `${Math.max(50, Math.round(km * 20) * 50)} m` : `${km.toFixed(1)} km`)
export const mapUrl = (p: Point) => `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`
