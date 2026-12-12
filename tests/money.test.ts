import { describe, expect, it } from 'vitest'
import { balanceDue, shopPayout } from '@/lib/money'

describe('money', () => {
  it('pays the shop 99 minus commission', () => {
    expect(shopPayout(0)).toBe(99)
    expect(shopPayout(10)).toBe(89) // commission rounds to 10
  })
  it('shows the balance to pay at the shop', () => expect(balanceDue(799)).toBe(700))
})
