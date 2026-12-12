import { createHmac } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { handleSmsHook } from '@/lib/sms-hook'

const key = Buffer.from('a-test-signing-key-of-32-bytes!!')
const env = {
  SEND_SMS_HOOK_SECRET: `v1,whsec_${key.toString('base64')}`,
  MSG91_AUTH_KEY: 'test-auth-key',
  MSG91_TEMPLATE_ID: 'test-template',
}
const now = 1_800_000_000_000
const payload = { user: { phone: '919999900001' }, sms: { otp: '561166' } }

/** A request signed the way Supabase Auth signs it (Standard Webhooks). */
function request(options: { body?: string; signed?: string; at?: number; signingKey?: Buffer } = {}) {
  const { body = JSON.stringify(payload), at = now / 1000, signingKey = key } = options
  const signed = options.signed ?? body
  const signature = createHmac('sha256', signingKey).update(`msg_1.${at}.${signed}`).digest('base64')
  return new Request('http://localhost/api/sms-hook', {
    method: 'POST', body,
    headers: { 'webhook-id': 'msg_1', 'webhook-timestamp': String(at), 'webhook-signature': `v1,${signature}` },
  })
}
const msg91 = (reply: object = { type: 'success' }, status = 200) => vi.fn<typeof fetch>(async () => Response.json(reply, { status }))
const run = (req: Request, send = msg91(), settings: Record<string, string> = env) => handleSmsHook(req, settings, send, now)

describe('SMS hook', () => {
  it('sends the code through MSG91', async () => {
    const send = msg91()
    expect((await run(request(), send)).status).toBe(200)
    const [url, init] = send.mock.calls[0]
    expect(url).toBe('https://control.msg91.com/api/v5/flow')
    expect((init!.headers as Record<string, string>).authkey).toBe('test-auth-key')
    expect(JSON.parse(init!.body as string)).toEqual({
      template_id: 'test-template', short_url: '0', recipients: [{ mobiles: '919999900001', otp: '561166' }],
    })
  })

  it('uses the variable name the message template has', async () => {
    const send = msg91()
    await run(request(), send, { ...env, MSG91_OTP_VAR: 'var1' })
    expect(JSON.parse(send.mock.calls[0][1]!.body as string).recipients[0].var1).toBe('561166')
  })

  it('refuses a request Supabase did not sign, and sends nothing', async () => {
    const unsigned = new Request('http://localhost/api/sms-hook', { method: 'POST', body: JSON.stringify(payload) })
    for (const forged of [
      unsigned,
      request({ signingKey: Buffer.from('someone-elses-key') }),
      request({ signed: JSON.stringify({ ...payload, user: { phone: '919999900002' } }) }),
      request({ at: now / 1000 - 600 }),
    ]) {
      const send = msg91()
      expect((await run(forged, send)).status).toBe(401)
      expect(send).not.toHaveBeenCalled()
    }
  })

  it('sends only to Indian mobile numbers', async () => {
    const send = msg91()
    const res = await run(request({ body: JSON.stringify({ user: { phone: '14155550100' }, sms: { otp: '1' } }) }), send)
    expect(res.status).toBe(400)
    expect(send).not.toHaveBeenCalled()
  })

  it('tells Supabase when the code did not go out', async () => {
    for (const send of [
      msg91({ type: 'error', message: 'template not found' }),
      msg91({ type: 'success' }, 500),
      vi.fn<typeof fetch>(async () => { throw new Error('timeout') }),
    ]) {
      const res = await run(request(), send)
      expect(res.status).toBe(502)
      expect(await res.json()).toEqual({ error: { http_code: 502, message: 'Could not send the code. Try again.' } })
    }
  })

  it('says so when it is not set up', async () => {
    const send = msg91()
    expect((await run(request(), send, {})).status).toBe(503)
    expect(send).not.toHaveBeenCalled()
  })
})
