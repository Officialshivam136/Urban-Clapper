/**
 * Supabase Auth's "Send SMS" hook: Auth makes the sign-in code, and this sends it through MSG91.
 * Only requests signed with the hook secret are accepted, so no one else can make us send messages.
 */
import { createHmac, timingSafeEqual } from 'node:crypto'
import { normalizeIndianPhone } from './phone'

type Env = Record<string, string | undefined>

const MAX_AGE_SECONDS = 300

/** Supabase reads this shape and passes the message on to whoever asked for the code. */
const fail = (http_code: number, message: string) => Response.json({ error: { http_code, message } }, { status: http_code })

/** Standard Webhooks: HMAC-SHA256 of "id.timestamp.body" with the base64 secret after "v1,whsec_". */
function signedBySupabase(headers: Headers, body: string, secret: string, now: number) {
  const id = headers.get('webhook-id')
  const timestamp = headers.get('webhook-timestamp')
  if (!id || !timestamp || !(Math.abs(now / 1000 - Number(timestamp)) <= MAX_AGE_SECONDS)) return false
  const key = Buffer.from(secret.replace(/^v1,whsec_/, ''), 'base64')
  const expected = createHmac('sha256', key).update(`${id}.${timestamp}.${body}`).digest()
  return (headers.get('webhook-signature') ?? '').split(' ').some(part => {
    const given = Buffer.from(part.replace(/^v1,/, ''), 'base64')
    return given.length === expected.length && timingSafeEqual(given, expected)
  })
}

async function sendThroughMsg91(mobile: string, otp: string, env: Env, send: typeof fetch) {
  const response = await send('https://control.msg91.com/api/v5/flow', {
    method: 'POST',
    headers: { authkey: env.MSG91_AUTH_KEY!, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      template_id: env.MSG91_TEMPLATE_ID,
      short_url: '0',
      recipients: [{ mobiles: mobile, [env.MSG91_OTP_VAR || 'otp']: otp }],
    }),
    // Auth waits 5 seconds for a hook.
    signal: AbortSignal.timeout(4000),
  })
  const reply = (await response.json().catch(() => null)) as { type?: string; message?: string } | null
  if (!response.ok || reply?.type !== 'success') throw new Error(`MSG91 ${response.status}: ${reply?.message ?? 'no success reply'}`)
}

export async function handleSmsHook(request: Request, env: Env, send: typeof fetch = fetch, now = Date.now()) {
  if (!env.SEND_SMS_HOOK_SECRET || !env.MSG91_AUTH_KEY || !env.MSG91_TEMPLATE_ID) return fail(503, 'SMS is not set up.')
  const body = await request.text()
  if (!signedBySupabase(request.headers, body, env.SEND_SMS_HOOK_SECRET, now)) return fail(401, 'Not signed.')

  const { user, sms } = JSON.parse(body) as { user?: { phone?: string }; sms?: { otp?: string } }
  const phone = normalizeIndianPhone(user?.phone ?? '')
  if (!phone || !sms?.otp) return fail(400, 'Use an Indian mobile number.')

  try {
    await sendThroughMsg91(phone.slice(1), sms.otp, env, send)
  } catch (error) {
    // The reason only: phone numbers and codes stay out of the logs.
    console.error('SMS not sent.', (error as Error).message)
    return fail(502, 'Could not send the code. Try again.')
  }
  return Response.json({})
}
