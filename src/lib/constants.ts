export const APP_NAME = 'URBAN CLAPPER'
export const BOOKING_AMOUNT = 99
export const DEFAULT_RADIUS_KM = 3
export const MIN_RADIUS_KM = 1
export const MAX_RADIUS_KM = 5 // also the farthest a shopper can be from a shop to see or book its pieces
export const STALE_DAYS = 14
export const UNPAID_HOURS = 2 // matches expire_unpaid() in the database
export const TIME_ZONE = 'Asia/Kolkata'

export const CATEGORIES = ['winter_wear', 'summer_wear', 'ethnic', 'other'] as const
export const AUDIENCES = ['men', 'women', 'kids'] as const
export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'FREE', '2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-11Y', '12-13Y'] as const
export const COLOURS = ['black', 'white', 'grey', 'red', 'maroon', 'pink', 'orange', 'yellow', 'green', 'blue', 'navy', 'purple', 'brown', 'beige', 'multicolour'] as const

export type Category = (typeof CATEGORIES)[number]
export type Audience = (typeof AUDIENCES)[number]
export type Size = (typeof SIZES)[number]
export type Colour = (typeof COLOURS)[number]

export const LABELS: Record<string, string> = {
  winter_wear: 'Winter wear',
  summer_wear: 'Summer wear',
  ethnic: 'Ethnic',
  other: 'Other',
  men: 'Men',
  women: 'Women',
  kids: 'Kids',
  FREE: 'Free size',
}
export const label = (value: string) => LABELS[value] ?? value.charAt(0).toUpperCase() + value.slice(1)
