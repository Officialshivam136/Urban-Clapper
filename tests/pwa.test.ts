import { existsSync, readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import manifest from '@/app/manifest'

describe('the install manifest', () => {
  const m = manifest()
  it('opens as its own app with 192, 512 and maskable icons that exist', () => {
    expect(m).toMatchObject({ id: '/', scope: '/', start_url: '/', display: 'standalone' })
    expect(m.icons!.map(i => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']))
    expect(m.icons!.some(i => i.purpose === 'maskable')).toBe(true)
    for (const icon of m.icons!) expect(existsSync(`public${icon.src}`), icon.src).toBe(true)
  })
})

describe('the service worker', () => {
  const origin = 'https://shop.test'
  let handlers: Record<string, (event: Record<string, unknown>) => void>
  let stored: Map<string, string>
  let network: ReturnType<typeof vi.fn>

  beforeEach(() => {
    handlers = {}
    stored = new Map()
    network = vi.fn(async () => ({ ok: true, clone: () => 'copy' }))
    const key = (r: string | { url: string }) => new URL(typeof r === 'string' ? r : r.url, origin).pathname
    const cache = {
      addAll: async (urls: string[]) => urls.forEach(u => stored.set(u, `cached ${u}`)),
      put: async (r: { url: string }, value: string) => void stored.set(key(r), value),
    }
    runInNewContext(readFileSync('public/sw.js', 'utf8'), {
      URL,
      fetch: network,
      caches: { open: async () => cache, match: async (r: string) => stored.get(key(r)), keys: async () => [], delete: async () => true },
      self: { location: { origin }, addEventListener: (name: string, fn: never) => { handlers[name] = fn }, skipWaiting: () => {}, clients: { claim: () => {} } },
    })
  })

  async function request(path: string, init: { mode?: string; method?: string } = {}) {
    let answer: Promise<unknown> | undefined
    handlers.fetch({ request: { url: origin + path, method: 'GET', mode: 'cors', ...init }, respondWith: (p: Promise<unknown>) => { answer = p } })
    return answer
  }
  const install = async () => {
    let done: Promise<unknown> = Promise.resolve()
    handlers.install({ waitUntil: (p: Promise<unknown>) => { done = p } })
    await done
  }

  it('shows the offline page when a page cannot be loaded', async () => {
    await install()
    network.mockRejectedValue(new Error('offline'))
    expect(await request('/bookings', { mode: 'navigate' })).toBe('cached /offline.html')
  })
  it('never keeps a page, because pages show live stock and personal bookings', async () => {
    await install()
    await request('/bookings', { mode: 'navigate' })
    expect([...stored.keys()]).not.toContain('/bookings')
  })
  it('keeps built assets so the app opens fast', async () => {
    await request('/_next/static/chunks/app.js')
    await request('/_next/static/chunks/app.js')
    expect(network).toHaveBeenCalledTimes(1)
  })
  it('leaves form posts and other sites alone', async () => {
    expect(await request('/_next/static/x.js', { method: 'POST' })).toBeUndefined()
    let touched = false
    handlers.fetch({ request: { url: 'https://other.test/a.js', method: 'GET', mode: 'cors' }, respondWith: () => { touched = true } })
    expect(touched).toBe(false)
  })
})
