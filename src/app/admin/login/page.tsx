'use client'
import { useActionState } from 'react'
import { HangTag } from '@/components/art'
import { Brand } from '@/components/brand'
import { adminSignIn } from './actions'

export default function AdminLoginPage() {
  const [state, action, pending] = useActionState(adminSignIn, {} as { error?: string })
  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-8">
      <div className="rise rounded-t-2xl bg-ink px-5 pb-5 text-white">
        <div className="flex justify-end gap-3" aria-hidden="true">
          <HangTag text="₹99" delay={-0.6} />
          <HangTag text="₹449" delay={-2} />
        </div>
        <p className="flex items-center gap-2 font-display text-xl font-extrabold"><Brand /></p>
        <h1 className="mt-1">Admin sign in</h1>
      </div>
      <form action={action} className="rise space-y-3 rounded-b-2xl border border-t-0 border-line bg-white p-5" style={{ '--i': 2 } as React.CSSProperties}>
        {state.error && <p role="alert" className="error">{state.error}</p>}
        <label className="label">Email<input className="field" name="email" type="email" autoComplete="username" required /></label>
        <label className="label">Password<input className="field" name="password" type="password" autoComplete="current-password" required /></label>
        <button className="btn w-full" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  )
}
