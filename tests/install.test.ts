import { describe, expect, it } from 'vitest'
import { installGuide } from '@/lib/install'

const android = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36'
const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'
const ipad = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15'
const windows = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36'
const guide = (userAgent: string, touches = 5) => installGuide(userAgent, touches).steps.join(' ')

describe('how to install, when the browser will not ask by itself', () => {
  it('sends an iPhone to the Share button', () => {
    expect(guide(iphone)).toMatch(/Share.*Add to Home Screen/)
  })
  it('knows an iPad that calls itself a Mac', () => {
    expect(guide(ipad, 5)).toContain('Share')
    expect(guide(ipad, 0)).not.toContain('Share')
  })
  it('sends Android to the browser menu', () => {
    expect(guide(android)).toMatch(/menu.*Install app/)
  })
  it('sends a computer to the address bar', () => {
    expect(guide(windows, 0)).toContain('address bar')
  })
  it('first gets a shopper out of a browser inside another app, which cannot install', () => {
    for (const inside of [`${android.replace('Pixel 8', 'Pixel 8; wv')}`, `${iphone} Instagram 300.0`, `${android} [FB_IAB/FB4A;FBAV/450.0]`]) {
      expect(guide(inside)).toMatch(/Chrome|Safari/)
      expect(installGuide(inside, 5).title).toBe('Open in your browser first')
    }
  })
})
