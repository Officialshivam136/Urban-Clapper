import { describe, expect, it } from 'vitest'
import { reminderMessage, shopMessage, shopperMessage, waLink } from '@/lib/whatsapp'

const booking = { title: 'Sweater', size: 'M' as const, price: 799, code: 'ABC234', status: 'awaiting_shop' as const,
  shopName: 'Sharma Garments', shopperPhone: '+919999900001' }

describe('WhatsApp messages', () => {
  it('builds a wa.me link', () => {
    expect(waLink('+919999900001', 'a b&c')).toBe('https://wa.me/919999900001?text=a%20b%26c')
  })
  it('asks the shop with the agreed wording and no shopper number', () => {
    expect(shopMessage(booking)).toBe('URBAN CLAPPER: Is this available? Sweater, size M, ₹799. Booking ABC234. Reply YES or NO.')
    expect(reminderMessage(booking)).toContain('ABC234')
    for (const text of [shopMessage(booking), reminderMessage(booking)]) expect(text).not.toContain('9999900001')
  })
  it('tells the shopper what happened, per status', () => {
    expect(shopperMessage({ ...booking, status: 'confirmed' })).toContain('Sharma Garments is holding')
    expect(shopperMessage({ ...booking, status: 'not_available' })).toContain('refund')
    expect(shopperMessage({ ...booking, status: 'pending_payment' })).toContain('₹99')
  })
})
