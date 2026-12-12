'use client'
import { useActionState, useEffect, useState } from 'react'
import { checkCode, sendCode, type LoginState } from './actions'

export function LoginForm({ returnTo }: { returnTo: string }) {
  const [sent, send, sending] = useActionState(sendCode, { step: 'phone' } as LoginState)
  const [checked, check, checking] = useActionState(checkCode, { step: 'code' } as LoginState)
  // Holds the send being corrected, so a new code closes the number form by itself.
  const [editedAt, setEditedAt] = useState<number>()
  const editing = editedAt !== undefined && editedAt === sent.sentAt
  const [wait, setWait] = useState(0)

  useEffect(() => {
    if (!sent.sentAt) return
    const tick = () => setWait(Math.max(0, 30 - Math.floor((Date.now() - sent.sentAt!) / 1000)))
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [sent.sentAt])

  if (sent.step !== 'code' || editing) {
    return (
      <form action={send} className="space-y-3">
        {sent.error && <p role="alert" className="error">{sent.error}</p>}
        <div>
          <label className="label" htmlFor="phone">Mobile number</label>
          <input className="field" id="phone" name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" required />
        </div>
        <button className="btn w-full" disabled={sending}>{sending ? 'Sending…' : 'Send code'}</button>
      </form>
    )
  }

  return (
    <div className="space-y-3">
      {checked.error && <p role="alert" className="error">{checked.error}</p>}
      {sent.error && <p role="alert" className="error">{sent.error}</p>}
      <form action={check} className="space-y-3">
        <input type="hidden" name="phone" value={sent.phone} />
        <input type="hidden" name="returnTo" value={returnTo} />
        <div>
          <label className="label" htmlFor="code">Code sent to {sent.phone}</label>
          <input className="field tracking-widest" id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required autoFocus />
        </div>
        <button className="btn w-full" disabled={checking}>{checking ? 'Checking…' : 'Sign in'}</button>
      </form>
      <form action={send} className="flex justify-between gap-3">
        <input type="hidden" name="phone" value={sent.phone} />
        <button type="button" className="underline" onClick={() => setEditedAt(sent.sentAt)}>Change number</button>
        <button className="underline disabled:no-underline disabled:text-muted" disabled={wait > 0 || sending}>
          {wait > 0 ? `Resend in ${wait}s` : 'Resend code'}
        </button>
      </form>
    </div>
  )
}
