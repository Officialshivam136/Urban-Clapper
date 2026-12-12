import { describe, expect, it } from 'vitest'
import { applyFilters, chips, facetCounts, filtersToQuery, parseFilters, type Item } from '@/lib/filters'
import { GROUPS, sizesFor, typesFor } from '@/lib/taxonomy'

const now = Date.parse('2026-12-12T12:00:00Z')
const item = (id: string, over: Partial<Item> = {}): Item => ({
  listing_id: id, title: id, price: 799, colour: 'black', item_type: 'tshirt', audience: 'men', fabric: 'cotton',
  occasion: 'casual', sizes: ['M'], image_path: null, shop_id: 's', shop_name: 'Sharma Garments', distance_km: 1,
  delivers_here: false, created_at: '2026-11-01T00:00:00Z', ...over,
})
const tee = item('tee', { price: 399, distance_km: 2 })
const jeans = item('jeans', { item_type: 'jeans', colour: 'blue', fabric: 'denim', sizes: ['32', '34'], price: 1199, distance_km: 0.5 })
const heels = item('heels', { item_type: 'heels', audience: 'women', occasion: 'wedding', sizes: ['UK5'], price: 1499, delivers_here: true, created_at: '2026-12-10T00:00:00Z' })
const all = [tee, jeans, heels]
const ids = (query: string) => applyFilters(all, parseFilters(new URLSearchParams(query)), now).map(i => i.listing_id)

describe('the catalogue', () => {
  it('covers every part of a wardrobe', () => {
    expect(GROUPS.map(g => g.id)).toEqual(['topwear', 'bottomwear', 'ethnic', 'winterwear', 'dresses', 'footwear', 'accessories'])
  })
  it('offers only the types each shopper wears', () => {
    expect(typesFor('women').map(t => t.id)).toContain('saree')
    expect(typesFor('men').map(t => t.id)).not.toContain('saree')
    expect(typesFor('kids').map(t => t.id)).toContain('sneakers')
  })
  it('sizes each type its own way', () => {
    expect(sizesFor('tshirt', 'men')).toContain('XL')
    expect(sizesFor('tshirt', 'kids')).toContain('4-5Y')
    expect(sizesFor('jeans', 'men')).toContain('32')
    expect(sizesFor('sneakers', 'women')).toContain('UK6')
    expect(sizesFor('sneakers', 'kids')).toContain('K10')
    expect(sizesFor('saree', 'women')).toEqual(['FREE'])
  })
})

describe('filtering', () => {
  it('shows everything, nearest first, when nothing is chosen', () => {
    expect(ids('')).toEqual(['jeans', 'heels', 'tee'])
  })
  it('narrows by shopper, group and type', () => {
    expect(ids('audience=women')).toEqual(['heels'])
    expect(ids('group=bottomwear')).toEqual(['jeans'])
    expect(ids('type=tshirt,heels')).toEqual(['heels', 'tee'])
  })
  it('accepts several choices in one filter, and needs every filter to match', () => {
    expect(ids('colour=blue,black&size=32,M')).toEqual(['jeans', 'tee'])
    expect(ids('colour=blue&size=M')).toEqual([])
    expect(ids('fabric=denim')).toEqual(['jeans'])
    expect(ids('occasion=wedding')).toEqual(['heels'])
  })
  it('narrows by price, delivery, newness and words', () => {
    expect(ids('max=499')).toEqual(['tee'])
    expect(ids('min=1000&max=1300')).toEqual(['jeans'])
    expect(ids('delivery=1')).toEqual(['heels'])
    expect(ids('new=1')).toEqual(['heels'])
    expect(ids('q=Jean')).toEqual(['jeans'])
    expect(ids('q=sharma+heel')).toEqual(['heels'])
  })
  it('sorts by price or newest', () => {
    expect(ids('sort=price_low')).toEqual(['tee', 'jeans', 'heels'])
    expect(ids('sort=price_high')).toEqual(['heels', 'jeans', 'tee'])
    expect(ids('sort=newest')[0]).toBe('heels')
  })
  it('ignores values it does not know', () => {
    expect(ids('audience=robots&type=cape&sort=random&min=abc&colour=wine')).toHaveLength(3)
  })
  it('survives the round trip through the address bar', () => {
    const query = 'audience=men&group=topwear&size=M%2CL&max=999&delivery=1&sort=newest'
    expect(filtersToQuery(parseFilters(new URLSearchParams(query)))).toBe(query)
  })
})

describe('filter counts and chips', () => {
  it('counts what each choice would give, keeping the other filters', () => {
    const filters = parseFilters(new URLSearchParams('audience=men&colour=blue'))
    expect(facetCounts(all, filters, 'colour', now)).toEqual({ black: 1, blue: 1 })
    expect(facetCounts(all, filters, 'type', now)).toEqual({ jeans: 1 })
  })
  it('lists each chosen value so it can be removed on its own', () => {
    const list = chips(parseFilters(new URLSearchParams('colour=blue,black&max=499')))
    expect(list.map(c => c.label)).toEqual(['Black', 'Blue', 'Up to ₹499'])
    expect(filtersToQuery(list[0].without)).toBe('colour=blue&max=499')
  })
})
