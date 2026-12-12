import { describe, expect, it } from 'vitest'
import { normalizeIndianPhone } from '@/lib/phone'

describe('normalizeIndianPhone', () => {
  it.each(['9999900001', '99999 00001', '+91 99999-00001', '09999900001', '919999900001'])('accepts %s', v =>
    expect(normalizeIndianPhone(v)).toBe('+919999900001'))
  it.each(['12345', '5999900001', 'abc', '+1 4155550100', '', '99999000012'])('rejects %s', v =>
    expect(normalizeIndianPhone(v)).toBeNull())
})
