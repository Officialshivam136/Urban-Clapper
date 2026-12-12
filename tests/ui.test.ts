import { describe, expect, it } from 'vitest'
import { parseSearchParams } from '@/lib/browse'
import { bookingSteps, browseHref } from '@/lib/ui'
import { isLocalSupabase } from '../scripts/local-only'

describe('bookingSteps', () => {
  const states = (status: Parameters<typeof bookingSteps>[0]) => bookingSteps(status, 'pickup')?.map(s => s.state)

  it('shows how far an open booking has got', () => {
    expect(states('pending_payment')).toEqual(['done', 'now', 'todo', 'todo'])
    expect(states('awaiting_shop')).toEqual(['done', 'done', 'now', 'todo'])
    expect(states('confirmed')).toEqual(['done', 'done', 'done', 'now'])
    expect(states('picked_up')).toEqual(['done', 'done', 'done', 'done'])
  })
  it('names the last step after how the piece arrives', () => {
    expect(bookingSteps('delivered', 'delivery')?.at(-1)?.name).toBe('Delivered')
    expect(bookingSteps('confirmed', 'pickup')?.at(-1)?.name).toBe('Collect')
  })
  it('has no progress line for a booking that fell through', () => {
    for (const status of ['expired', 'cancelled', 'not_available', 'not_bought', 'no_show'] as const) {
      expect(bookingSteps(status, 'pickup')).toBeNull()
    }
  })
})

describe('browseHref', () => {
  const here = { lat: 26.8467, lng: 80.9462 }
  it('changes the category and keeps the other choices, without putting the location in the address', () => {
    const query = parseSearchParams({ audience: 'women', radius: '5', category: 'ethnic' }, here)
    expect(browseHref(query, 'winter_wear')).toBe('/?category=winter_wear&audience=women&radius=5')
    expect(browseHref(query, undefined)).toBe('/?audience=women&radius=5')
  })
  it('is the plain home page when nothing is chosen', () => {
    expect(browseHref(parseSearchParams({}, here), undefined)).toBe('/')
  })
})

describe('isLocalSupabase', () => {
  it('lets sample data into a local database only', () => {
    expect(isLocalSupabase('http://127.0.0.1:54321')).toBe(true)
    expect(isLocalSupabase('http://localhost:54321')).toBe(true)
    for (const url of ['https://abc.supabase.co', 'https://localhost.evil.test', '', undefined]) expect(isLocalSupabase(url)).toBe(false)
  })
})
