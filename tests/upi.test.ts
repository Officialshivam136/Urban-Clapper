import { describe, expect, it } from 'vitest'
import { upiLink } from '@/lib/upi'

describe('UPI payment link', () => {
  it('fills in who is paid, ₹99 and the booking code', () => {
    const url = new URL(upiLink('urbanclapper@okbank', 'AB12CD'))
    expect(url.protocol).toBe('upi:')
    expect(Object.fromEntries(url.searchParams)).toEqual({ pa: 'urbanclapper@okbank', pn: 'URBAN CLAPPER', am: '99', cu: 'INR', tn: 'AB12CD' })
  })
  it('writes spaces as %20, which every UPI app reads', () => {
    expect(upiLink('a@b', 'AB12CD')).toContain('pn=URBAN%20CLAPPER')
  })
})
