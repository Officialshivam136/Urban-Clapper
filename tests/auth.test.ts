import { describe, expect, it } from 'vitest'
import { isAdmin } from '@/lib/admin-check'
import { safeReturnTo } from '@/lib/return-to'

const email = process.env.ADMIN_EMAIL!

describe('isAdmin', () => {
  it('accepts the admin email that carries the admin role', () => {
    expect(isAdmin({ email, app_metadata: { role: 'admin' } })).toBe(true)
    expect(isAdmin({ email: email.toUpperCase(), app_metadata: { role: 'admin' } })).toBe(true)
  })
  it('rejects everyone else', () => {
    expect(isAdmin({ email, app_metadata: {} })).toBe(false) // signed up with the admin's address
    expect(isAdmin({ email: 'other@x.test', app_metadata: { role: 'admin' } })).toBe(false)
    expect(isAdmin({ app_metadata: {} })).toBe(false) // phone-only shopper
    expect(isAdmin(null)).toBe(false)
  })
})

describe('safeReturnTo', () => {
  it('keeps same-site paths', () => {
    expect(safeReturnTo('/listing/1/book?size=M')).toBe('/listing/1/book?size=M')
  })
  it.each(['//evil.test', 'https://evil.test', '/\\evil.test', '/\t/evil.test', '/\n/evil.test', '/\r\\evil.test', 'bookings', '', undefined])('replaces %s', v =>
    expect(safeReturnTo(v)).toBe('/bookings'))
})
