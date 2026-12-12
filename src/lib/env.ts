import { normalizeIndianPhone } from './phone'

const REQUIRED = [
  'NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY',
  'ADMIN_EMAIL', 'PAYMENT_LINK_URL', 'SUPPORT_WHATSAPP',
] as const

/** What would break for a real user. Empty means the app can go live. */
export function settingsProblems(env: Record<string, string | undefined>): string[] {
  const problems: string[] = REQUIRED.filter(name => !env[name]?.trim()).map(name => `${name} is not set.`)
  if (env.PAYMENT_LINK_URL && !env.PAYMENT_LINK_URL.startsWith('https://')) problems.push('PAYMENT_LINK_URL must start with https://.')
  if (env.SUPPORT_WHATSAPP && !normalizeIndianPhone(env.SUPPORT_WHATSAPP)) problems.push('SUPPORT_WHATSAPP must be a 10-digit mobile number.')
  // Set only when codes go out through MSG91 (see api/sms-hook). Half a set would break sign-in.
  const sms = ['MSG91_AUTH_KEY', 'MSG91_TEMPLATE_ID', 'SEND_SMS_HOOK_SECRET']
  if (sms.some(name => env[name]?.trim())) problems.push(...sms.filter(name => !env[name]?.trim()).map(name => `${name} is not set.`))
  return problems
}
