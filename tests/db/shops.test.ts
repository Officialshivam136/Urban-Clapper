import { beforeEach, describe, expect, it } from 'vitest'
import { listShops, saveShop, shopSchema } from '@/lib/shops'
import { resetDb } from './helpers'

const input = {
  name: 'Sharma Garments', owner_name: 'R. Sharma', whatsapp_number: '99999 00010', address: 'Main Market',
  lat: '26.85', lng: '80.95', hours: '10am - 9pm', delivers: false, delivery_radius_km: '', status: 'pending',
}

beforeEach(resetDb)

describe('shops', () => {
  it('saves and reads back latitude and longitude in the right order', async () => {
    await saveShop(shopSchema.parse(input))
    const [shop] = await listShops()
    expect([shop.lat, shop.lng]).toEqual([26.85, 80.95])
    expect(shop.whatsapp_number).toBe('+919999900010')
    expect(shop.status).toBe('pending')
  })

  it('updates an existing shop', async () => {
    const saved = await saveShop(shopSchema.parse(input))
    await saveShop(shopSchema.parse({ ...input, status: 'live' }), saved.id)
    expect((await listShops()).map(s => s.status)).toEqual(['live'])
  })

  it('rejects a bad WhatsApp number, empty location and delivery without a radius', () => {
    expect(shopSchema.safeParse({ ...input, whatsapp_number: '123' }).success).toBe(false)
    expect(shopSchema.safeParse({ ...input, lat: '' }).success).toBe(false)
    expect(shopSchema.safeParse({ ...input, lng: '200' }).success).toBe(false)
    expect(shopSchema.safeParse({ ...input, delivers: true }).success).toBe(false)
    expect(shopSchema.safeParse({ ...input, delivers: true, delivery_radius_km: '0' }).success).toBe(false)
    expect(shopSchema.safeParse({ ...input, delivers: true, delivery_radius_km: '3' }).success).toBe(true)
  })
})
