'use client'
import { useActionState } from 'react'
import { adminSignIn } from './actions'

export default function AdminLoginPage() {
  const [state, action, pending] = useActionState(adminSignIn, {} as { error?: string })
  return (
    <form action={action} className="mx-auto max-w-sm space-y-3 px-4 py-10">
      <h1>URBAN CLAPPER admin</h1>
      {state.error && <p role="alert" className="error">{state.error}</p>}
      <label className="label">Email<input className="field" name="email" type="email" autoComplete="username" required /></label>
      <label className="label">Password<input className="field" name="password" type="password" autoComplete="current-password" required /></label>
      <button className="btn w-full" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
    </form>
  )
}
