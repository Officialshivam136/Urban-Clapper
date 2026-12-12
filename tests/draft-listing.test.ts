import { afterEach, describe, expect, it, vi } from 'vitest'
import { draftListing, type DraftClient } from '@/lib/ai/draft-listing'
import { fitWithin } from '@/lib/resize-image'

const image = { base64: 'aGVsbG8=', mediaType: 'image/jpeg' as const }
const good = { title: 'Maroon woollen sweater', item_type: 'sweater', audience: 'men', colour: 'maroon', fabric: 'wool', occasion: null }

function fake(reply: { stop_reason?: string; text?: string } | Error) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars
  const create = vi.fn(async (_request: Record<string, any>, _options?: Record<string, unknown>) => {
    if (reply instanceof Error) throw reply
    return { stop_reason: reply.stop_reason ?? 'end_turn', content: [{ type: 'text', text: reply.text ?? JSON.stringify(good) }] }
  })
  return { create, client: { beta: { messages: { create } } } as unknown as DraftClient }
}

afterEach(() => vi.unstubAllEnvs())

describe('draftListing', () => {
  it('returns the parsed draft', async () => {
    const { client, create } = fake({})
    expect(await draftListing(image, client)).toEqual(good)
    const request = create.mock.calls[0][0]
    expect(request.model).toBe('claude-opus-5-5')
    expect(request.fallbacks).toBe('default')
    expect(request.messages[0].content[0]).toMatchObject({ type: 'image', source: { data: image.base64 } })
  })

  it('gives up after 30 seconds instead of keeping the admin waiting', async () => {
    const { client, create } = fake({})
    await draftListing(image, client)
    expect(create.mock.calls[0][1]).toEqual({ timeout: 30_000, maxRetries: 0 })
  })

  it('sends no fallback setting for a model without it', async () => {
    vi.stubEnv('LISTING_MODEL', 'claude-haiku-5-5')
    const { client, create } = fake({})
    await draftListing(image, client)
    expect(create.mock.calls[0][0]).toMatchObject({ model: 'claude-haiku-5-5' })
    expect(create.mock.calls[0][0]).not.toHaveProperty('fallbacks')
    expect(create.mock.calls[0][0]).not.toHaveProperty('betas')
  })

  it.each([
    ['a refusal', { stop_reason: 'refusal' }],
    ['a cut-off reply', { stop_reason: 'max_tokens' }],
    ['invalid JSON', { text: 'sorry' }],
    ['a value outside the fixed lists', { text: JSON.stringify({ ...good, colour: 'wine' }) }],
    ['an API error', new Error('overloaded')],
  ])('returns null on %s', async (_name, reply) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(await draftListing(image, fake(reply).client)).toBeNull()
  })
})

describe('without an API key', () => {
  it('asks for the form to be filled by hand and calls nothing', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', '')
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(await draftListing(image)).toBeNull()
    expect(error).not.toHaveBeenCalled()
  })
})

describe('fitWithin', () => {
  it('shrinks the long side to the limit and never enlarges', () => {
    expect(fitWithin(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 })
    expect(fitWithin(3000, 4000, 1600)).toEqual({ width: 1200, height: 1600 })
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 })
  })
})
