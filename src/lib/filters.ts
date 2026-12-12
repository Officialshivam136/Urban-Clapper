/** The shopper's choices: read from the address bar, applied on the phone, so results change at once. */
import { COLOURS, label } from './constants'
import { AUDIENCES, FABRICS, GROUPS, ITEM_TYPES, OCCASIONS, SIZES, TYPES, type Audience, type GroupId, type ItemType } from './taxonomy'

export type Item = {
  listing_id: string
  title: string
  price: number
  colour: string
  item_type: ItemType
  audience: Audience
  fabric: string | null
  occasion: string | null
  sizes: string[]
  image_path: string | null
  shop_id: string
  shop_name: string
  distance_km: number
  delivers_here: boolean
  created_at: string
}

export const SORTS = { nearest: 'Nearest first', price_low: 'Price: low to high', price_high: 'Price: high to low', newest: 'Newest first' } as const
export type Sort = keyof typeof SORTS
export const NEW_DAYS = 7

const LISTS = { type: ITEM_TYPES, size: SIZES, colour: COLOURS, fabric: FABRICS, occasion: OCCASIONS } as const
export type Facet = keyof typeof LISTS
const FACETS = Object.keys(LISTS) as Facet[]

export type Filters = { [K in Facet]: string[] } & {
  audience?: Audience
  group?: GroupId
  min?: number
  max?: number
  delivery: boolean
  fresh: boolean
  q: string
  sort: Sort
}

export function parseFilters(params: URLSearchParams): Filters {
  const number = (key: string) => {
    const n = Number(params.get(key) || NaN)
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined
  }
  let min = number('min')
  let max = number('max')
  if (min !== undefined && max !== undefined && min > max) [min, max] = [max, min]
  const lists = Object.fromEntries(FACETS.map(facet => {
    const chosen = (params.get(facet) ?? '').split(',')
    return [facet, (LISTS[facet] as readonly string[]).filter(v => chosen.includes(v))]
  })) as { [K in Facet]: string[] }
  return {
    ...lists,
    audience: AUDIENCES.find(a => a === params.get('audience')),
    group: GROUPS.find(g => g.id === params.get('group'))?.id,
    min,
    max,
    delivery: params.get('delivery') === '1',
    fresh: params.get('new') === '1',
    q: (params.get('q') ?? '').slice(0, 60),
    sort: Object.hasOwn(SORTS, params.get('sort') ?? '') ? (params.get('sort') as Sort) : 'nearest',
  }
}

export function filtersToQuery(f: Filters): string {
  const entries: [string, string | number | undefined][] = [
    ['audience', f.audience], ['group', f.group],
    ...FACETS.map(facet => [facet, f[facet].join(',')] as [string, string]),
    ['min', f.min], ['max', f.max], ['delivery', f.delivery ? 1 : undefined], ['new', f.fresh ? 1 : undefined],
    ['q', f.q], ['sort', f.sort === 'nearest' ? undefined : f.sort],
  ]
  return new URLSearchParams(entries.filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)])).toString()
}

const valuesOf = (item: Item, facet: Facet): string[] =>
  facet === 'type' ? [item.item_type]
    : facet === 'size' ? item.sizes
      : facet === 'colour' ? [item.colour]
        : [item[facet] ?? '']

function matches(item: Item, f: Filters, now: number, skip?: Facet) {
  const words = f.q.toLowerCase().split(/\s+/).filter(Boolean)
  const text = `${item.title} ${item.shop_name} ${label(item.item_type)} ${label(TYPES[item.item_type].group)}`.toLowerCase()
  return (!f.audience || item.audience === f.audience)
    && (!f.group || TYPES[item.item_type].group === f.group)
    && FACETS.every(facet => facet === skip || f[facet].length === 0 || valuesOf(item, facet).some(v => f[facet].includes(v)))
    && (f.min === undefined || item.price >= f.min)
    && (f.max === undefined || item.price <= f.max)
    && (!f.delivery || item.delivers_here)
    && (!f.fresh || now - Date.parse(item.created_at) < NEW_DAYS * 86_400_000)
    && words.every(word => text.includes(word))
}

export function applyFilters(items: Item[], f: Filters, now: number): Item[] {
  const order: Record<Sort, (a: Item, b: Item) => number> = {
    nearest: (a, b) => a.distance_km - b.distance_km,
    price_low: (a, b) => a.price - b.price,
    price_high: (a, b) => b.price - a.price,
    newest: (a, b) => b.created_at.localeCompare(a.created_at),
  }
  return items.filter(item => matches(item, f, now)).sort(order[f.sort])
}

/** How many pieces each value of a filter would show, with every other filter left as it is. */
export function facetCounts(items: Item[], f: Filters, facet: Facet, now: number): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const item of items) {
    if (!matches(item, f, now, facet)) continue
    for (const value of valuesOf(item, facet)) if (value) counts[value] = (counts[value] ?? 0) + 1
  }
  return counts
}

export function chips(f: Filters): { label: string; without: Filters }[] {
  const list = FACETS.flatMap(facet => f[facet].map(value => ({
    label: facet === 'size' && value !== 'FREE' ? `Size ${label(value)}` : label(value),
    without: { ...f, [facet]: f[facet].filter(v => v !== value) },
  })))
  if (f.min !== undefined || f.max !== undefined) {
    const text = f.min === undefined ? `Up to ₹${f.max}` : f.max === undefined ? `₹${f.min} and above` : `₹${f.min} to ₹${f.max}`
    list.push({ label: text, without: { ...f, min: undefined, max: undefined } })
  }
  if (f.delivery) list.push({ label: 'Delivers to you', without: { ...f, delivery: false } })
  if (f.fresh) list.push({ label: 'New this week', without: { ...f, fresh: false } })
  if (f.q) list.push({ label: `"${f.q}"`, without: { ...f, q: '' } })
  return list
}

/** Ready-made picks. Each is a saved set of filters. */
export const COLLECTIONS = [
  { name: 'Under ₹499', line: 'Easy on the pocket', query: 'max=499', colour: 'bg-haldi text-ink' },
  { name: 'Wedding and festive', line: 'For the big days', query: 'occasion=festive%2Cwedding', colour: 'bg-rani text-white' },
  { name: 'New this week', line: 'Just off the rail', query: 'new=1&sort=newest', colour: 'bg-ink text-white' },
  { name: 'Office wear', line: 'Sharp and simple', query: 'occasion=formal', colour: 'bg-ink text-white' },
  { name: 'Sports', line: 'Made to move', query: 'occasion=sports', colour: 'bg-rani text-white' },
  { name: 'Delivered to you', line: 'Shops that bring it', query: 'delivery=1', colour: 'bg-haldi text-ink' },
] as const
