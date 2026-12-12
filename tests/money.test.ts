import { describe, expect, it } from 'vitest'
import { balanceDue } from '@/lib/money'

describe('money', () => {
  it('shows the balance to pay at the shop', () => expect(balanceDue(799)).toBe(700))
})
