import { AUDIENCES, CATEGORIES, COLOURS, DEFAULT_RADIUS_KM, MAX_RADIUS_KM, MIN_RADIUS_KM, SIZES,
  type Audience, type Category, type Colour, type Size } from './constants'

export type RawParams = Record<string, string | string[] | undefined>
export type Point = { lat: number; lng: number }
export type SearchQuery = Point & {
  radiusKm: number
  fromMarketCentre: boolean
  category?: Category
  audience?: Audience
  colour?: Colour
  size?: Size
  min?: number
  max?: number
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
const num = (v: string | string[] | undefined) => {
  const text = one(v)?.trim()
  const n = text ? Number(text) : NaN
  return Number.isFinite(n) ? n : undefined
}
const pick = <T extends string>(v: string | string[] | undefined, list: readonly T[]) => list.find(x => x === one(v))

export function parseSearchParams(params: RawParams): SearchQuery {
  const lat = num(params.lat)
  const lng = num(params.lng)
  const located = lat !== undefined && lng !== undefined && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
  const query: SearchQuery = {
    lat: located ? lat : Number(process.env.MARKET_LAT),
    lng: located ? lng : Number(process.env.MARKET_LNG),
    radiusKm: Math.min(MAX_RADIUS_KM, Math.max(MIN_RADIUS_KM, num(params.radius) ?? DEFAULT_RADIUS_KM)),
    fromMarketCentre: !located,
  }
  let min = num(params.min)
  let max = num(params.max)
  if (min !== undefined && min < 0) min = undefined
  if (max !== undefined && max < 0) max = undefined
  if (min !== undefined && max !== undefined && min > max) [min, max] = [max, min]

  const optional = {
    category: pick(params.category, CATEGORIES),
    audience: pick(params.audience, AUDIENCES),
    colour: pick(params.colour, COLOURS),
    size: pick(params.size, SIZES),
    min: min === undefined ? undefined : Math.round(min),
    max: max === undefined ? undefined : Math.round(max),
  }
  return Object.assign(query, Object.fromEntries(Object.entries(optional).filter(([, v]) => v !== undefined)))
}

export function distanceKm(a: Point, b: Point) {
  const rad = (d: number) => (d * Math.PI) / 180
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2
    + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

/** Whole km to the market, only for a located shopper too far for the widest search to reach it. */
export function farFromMarket(query: Point & { fromMarketCentre: boolean }, market: Point) {
  if (query.fromMarketCentre) return undefined
  const km = distanceKm(query, market)
  return km > MAX_RADIUS_KM ? Math.round(km) : undefined
}

export const formatKm = (km: number) => (km < 1 ? `${Math.max(50, Math.round(km * 20) * 50)} m` : `${km.toFixed(1)} km`)
export const mapUrl = (p: Point) => `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`
