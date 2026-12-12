import { beforeEach, describe, expect, it } from 'vitest'
import { listListings } from '@/lib/listings'
import { ownShops, ownsListing, registerShop, updateOwnShop } from '@/lib/seller'
import { getShop, listShops, setShopStatus } from '@/lib/shops'
import { resetDb, seedListing, seedShop } from './helpers'

beforeEach(resetDb)

const MINE = '+919999900001'
const form = (overrides: Record<string, string> = {}) => ({
  name: 'Gupta Fashion', owner_name: 'S. Gupta', address: 'Station Road', hours: '10am - 8pm',
  lat: '26.85', lng: '80.95', delivery_radius_km: '', ...overrides,
})

describe('a shopkeeper registering', () => {
  it('creates a hidden shop under the number they signed in with', async () => {
    expect(await registerShop(MINE, form({ status: 'live', whatsapp_number: '+919999900002' }))).toEqual({})
    const [shop] = await ownShops(MINE)
    expect(shop).toMatchObject({ name: 'Gupta Fashion', status: 'pending', whatsapp_number: MINE })
  })

  it('says what is missing and saves nothing', async () => {
    expect((await registerShop(MINE, form({ name: '' }))).error).toMatch(/shop name/)
    expect(await listShops()).toEqual([])
  })

  it('finds a shop the admin already added with that number, and does not make a second', async () => {
    await seedShop({ whatsapp_number: MINE })
    expect((await registerShop(MINE, form())).error).toBeTruthy()
    expect(await ownShops(MINE)).toHaveLength(1)
  })
})

describe('what a shopkeeper may touch', () => {
  it('changes their own details but not their approval or number', async () => {
    const shop = await seedShop({ whatsapp_number: MINE, status: 'paused' })
    expect(await updateOwnShop(MINE, shop.id, form({ status: 'live', whatsapp_number: '+919999900002' }))).toEqual({})
    expect(await getShop(shop.id)).toMatchObject({ name: 'Gupta Fashion', status: 'paused', whatsapp_number: MINE })
  })

  it('cannot change another shop or its pieces', async () => {
    const other = await seedShop()
    const theirs = await seedListing(other.id)
    const mine = await seedListing((await seedShop({ whatsapp_number: MINE })).id)
    expect((await updateOwnShop(MINE, other.id, form())).error).toBeTruthy()
    expect((await getShop(other.id))!.name).toBe('Sharma Garments')
    expect(await ownsListing(MINE, theirs.id)).toBe(false)
    expect(await ownsListing(MINE, mine.id)).toBe(true)
  })

  it('lists only the pieces of the shops asked for', async () => {
    await seedListing((await seedShop()).id)
    const shop = await seedShop({ whatsapp_number: MINE })
    await seedListing(shop.id, { title: 'My kurta' })
    expect((await listListings([shop.id])).map(l => l.title)).toEqual(['My kurta'])
  })
})

describe('approval', () => {
  it('the admin makes a waiting shop live', async () => {
    await registerShop(MINE, form())
    const [shop] = await ownShops(MINE)
    await setShopStatus(shop.id, 'live')
    expect((await getShop(shop.id))!.status).toBe('live')
  })
})
