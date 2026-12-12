export const APP_NAME = 'URBAN CLAPPER'
export const BOOKING_AMOUNT = 99
export const DEFAULT_RADIUS_KM = 3
export const MIN_RADIUS_KM = 1
export const MAX_RADIUS_KM = 5 // also the farthest a shopper can be from a shop to see or book its pieces
export const STALE_DAYS = 14
export const UNPAID_HOURS = 2 // matches expire_unpaid() in the database
export const TIME_ZONE = 'Asia/Kolkata'

export { AUDIENCES, SIZES, type Audience, type Size } from './taxonomy'
import { GROUPS, TYPES } from './taxonomy'

export const COLOURS = ['black', 'white', 'grey', 'red', 'maroon', 'pink', 'orange', 'yellow', 'green', 'blue', 'navy', 'purple', 'brown', 'beige', 'multicolour'] as const

export type Colour = (typeof COLOURS)[number]

export const LABELS: Record<string, string> = {
  ...Object.fromEntries(GROUPS.map(g => [g.id, g.name])),
  ...Object.fromEntries(Object.entries(TYPES).map(([id, t]) => [id, t.name])),
  men: 'Men',
  women: 'Women',
  kids: 'Kids',
  FREE: 'Free size',
}
/** "UK7" reads "UK 7"; kids' shoe "K10" reads "Kids 10". */
export const label = (value: string) =>
  LABELS[value] ?? (/^UK\d/.test(value) ? `UK ${value.slice(2)}` : /^K\d/.test(value) ? `Kids ${value.slice(1)}` : value.charAt(0).toUpperCase() + value.slice(1))
