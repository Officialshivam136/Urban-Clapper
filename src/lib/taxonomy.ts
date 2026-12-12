/** What the market sells: groups, the types in each, who wears them and how they are sized. */
export const AUDIENCES = ['men', 'women', 'kids'] as const
export type Audience = (typeof AUDIENCES)[number]

export const GROUPS = [
  { id: 'topwear', name: 'Topwear' },
  { id: 'bottomwear', name: 'Bottomwear' },
  { id: 'ethnic', name: 'Ethnic wear' },
  { id: 'winterwear', name: 'Winterwear' },
  { id: 'dresses', name: 'Dresses' },
  { id: 'footwear', name: 'Footwear' },
  { id: 'accessories', name: 'Accessories' },
] as const
export type GroupId = (typeof GROUPS)[number]['id']

type Fit = 'clothing' | 'waist' | 'shoe' | 'free'
type TypeInfo = { group: GroupId; name: string; fit: Fit; for: readonly Audience[] }

const EVERYONE = AUDIENCES
const type = (group: GroupId, name: string, fit: Fit, audiences: readonly Audience[] = EVERYONE): TypeInfo =>
  ({ group, name, fit, for: audiences })

export const TYPES = {
  tshirt: type('topwear', 'T-shirts', 'clothing'),
  shirt: type('topwear', 'Shirts', 'clothing'),
  top: type('topwear', 'Tops', 'clothing', ['women', 'kids']),
  jeans: type('bottomwear', 'Jeans', 'waist'),
  trousers: type('bottomwear', 'Trousers', 'waist'),
  shorts: type('bottomwear', 'Shorts', 'waist'),
  skirt: type('bottomwear', 'Skirts', 'waist', ['women', 'kids']),
  leggings: type('bottomwear', 'Leggings', 'clothing', ['women', 'kids']),
  kurta: type('ethnic', 'Kurtas', 'clothing'),
  ethnic_set: type('ethnic', 'Suits and sets', 'clothing'),
  saree: type('ethnic', 'Sarees', 'free', ['women']),
  lehenga: type('ethnic', 'Lehengas', 'clothing', ['women', 'kids']),
  sherwani: type('ethnic', 'Sherwanis', 'clothing', ['men', 'kids']),
  sweater: type('winterwear', 'Sweaters', 'clothing'),
  hoodie: type('winterwear', 'Hoodies', 'clothing'),
  jacket: type('winterwear', 'Jackets', 'clothing'),
  shawl: type('winterwear', 'Shawls', 'free', ['men', 'women']),
  dress: type('dresses', 'Dresses', 'clothing', ['women', 'kids']),
  jumpsuit: type('dresses', 'Jumpsuits', 'clothing', ['women', 'kids']),
  sneakers: type('footwear', 'Sneakers', 'shoe'),
  formal_shoes: type('footwear', 'Formal shoes', 'shoe', ['men', 'women']),
  sandals: type('footwear', 'Sandals', 'shoe'),
  heels: type('footwear', 'Heels', 'shoe', ['women']),
  juttis: type('footwear', 'Juttis', 'shoe'),
  boots: type('footwear', 'Boots', 'shoe'),
  bag: type('accessories', 'Bags', 'free'),
  watch: type('accessories', 'Watches', 'free'),
  belt: type('accessories', 'Belts', 'free'),
  cap: type('accessories', 'Caps', 'free'),
  sunglasses: type('accessories', 'Sunglasses', 'free'),
  jewellery: type('accessories', 'Jewellery', 'free', ['women', 'kids']),
} satisfies Record<string, TypeInfo>

export type ItemType = keyof typeof TYPES
export const ITEM_TYPES = Object.keys(TYPES) as [ItemType, ...ItemType[]]

export const typesFor = (audience?: Audience, group?: GroupId) =>
  ITEM_TYPES.map(id => ({ id, ...TYPES[id] }))
    .filter(t => (!audience || t.for.includes(audience)) && (!group || t.group === group))

export const CLOTHING_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'] as const
export const AGE_SIZES = ['2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-11Y', '12-13Y'] as const
export const WAIST_SIZES = ['26', '28', '30', '32', '34', '36', '38', '40'] as const
export const SHOE_SIZES = ['UK3', 'UK4', 'UK5', 'UK6', 'UK7', 'UK8', 'UK9', 'UK10', 'UK11'] as const
export const KIDS_SHOE_SIZES = ['K6', 'K8', 'K10', 'K12', 'UK1', 'UK2', 'UK3'] as const
export const SIZES = [...new Set([...CLOTHING_SIZES, ...AGE_SIZES, ...WAIST_SIZES, ...KIDS_SHOE_SIZES, ...SHOE_SIZES, 'FREE' as const])]
export type Size = (typeof SIZES)[number]

export function sizesFor(itemType: ItemType, audience: Audience): readonly Size[] {
  const { fit } = TYPES[itemType]
  if (fit === 'free') return ['FREE']
  if (fit === 'shoe') return audience === 'kids' ? KIDS_SHOE_SIZES : SHOE_SIZES
  if (audience === 'kids') return AGE_SIZES
  return fit === 'waist' ? WAIST_SIZES : CLOTHING_SIZES
}

export const FABRICS = ['cotton', 'denim', 'wool', 'silk', 'linen', 'polyester', 'leather', 'metal', 'other'] as const
export const OCCASIONS = ['casual', 'formal', 'festive', 'wedding', 'sports'] as const
export type Fabric = (typeof FABRICS)[number]
export type Occasion = (typeof OCCASIONS)[number]
