import { describe, expect, it } from 'vitest'
import { settingsProblems } from '@/lib/env'
import { securityHeaders } from '@/lib/security-headers'

const good = {
  NEXT_PUBLIC_SUPABASE_URL: 'https://abc.supabase.co', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'a', SUPABASE_SERVICE_ROLE_KEY: 's',
  ADMIN_EMAIL: 'owner@example.com', PAYMENT_LINK_URL: 'https://pay.example.com/99', SUPPORT_WHATSAPP: '9999900000',
}

describe('settingsProblems', () => {
  it('passes a complete set', () => {
    expect(settingsProblems(good)).toEqual([])
  })
  it('names every missing setting', () => {
    expect(settingsProblems({}).join()).toMatch(/SUPABASE_URL.*ANON_KEY.*SERVICE_ROLE.*ADMIN_EMAIL.*SUPPORT_WHATSAPP.*UPI_ID or PAYMENT_LINK/)
  })
  it('wants all of the MSG91 settings once one is set', () => {
    expect(settingsProblems({ ...good, MSG91_AUTH_KEY: 'k' }).join()).toMatch(/MSG91_TEMPLATE_ID.*SEND_SMS_HOOK_SECRET/)
    expect(settingsProblems({ ...good, MSG91_AUTH_KEY: 'k', MSG91_TEMPLATE_ID: 't', SEND_SMS_HOOK_SECRET: 'v1,whsec_x' })).toEqual([])
  })
  it('takes a UPI ID in place of a payment link, and checks its shape', () => {
    const upi = { ...good, PAYMENT_LINK_URL: '', UPI_ID: 'urbanclapper@okbank' }
    expect(settingsProblems(upi)).toEqual([])
    expect(settingsProblems({ ...upi, UPI_ID: '9999900000' }).join()).toContain('UPI_ID')
  })
  it('refuses a payment link that is not https, and a support number that is not a mobile', () => {
    expect(settingsProblems({ ...good, PAYMENT_LINK_URL: 'http://pay.example.com' }).join()).toContain('PAYMENT_LINK_URL')
    expect(settingsProblems({ ...good, SUPPORT_WHATSAPP: '12345' }).join()).toContain('SUPPORT_WHATSAPP')
  })
})

describe('securityHeaders', () => {
  const headers = Object.fromEntries(securityHeaders('https://abc.supabase.co', false).map(h => [h.key, h.value]))
  it('stops other sites framing the app and limits what the page may load', () => {
    expect(headers['Content-Security-Policy']).toContain("frame-ancestors 'none'")
    expect(headers['Content-Security-Policy']).toContain("img-src 'self' data: blob: https://abc.supabase.co")
    expect(headers['Content-Security-Policy']).not.toContain('unsafe-eval')
  })
  it('allows location for this app only and forces https', () => {
    expect(headers['Permissions-Policy']).toContain('geolocation=(self)')
    expect(headers['Strict-Transport-Security']).toContain('max-age=')
    expect(headers['X-Content-Type-Options']).toBe('nosniff')
  })
  it('lets the development tools run', () => {
    const csp = securityHeaders('http://127.0.0.1:54321', true).find(h => h.key === 'Content-Security-Policy')!.value
    expect(csp).toContain("'unsafe-eval'")
    expect(csp).not.toContain('upgrade-insecure-requests')
  })
})
