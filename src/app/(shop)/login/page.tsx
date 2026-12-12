import { safeReturnTo } from '@/lib/return-to'
import { LoginForm } from './login-form'

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ returnTo?: string }> }) {
  const returnTo = safeReturnTo((await searchParams).returnTo)
  return (
    <div className="max-w-sm space-y-4">
      <h1>Sign in with your mobile number</h1>
      <LoginForm returnTo={returnTo} />
    </div>
  )
}
