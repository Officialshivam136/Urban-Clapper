import { handleSmsHook } from '@/lib/sms-hook'

/** Point Supabase's "Send SMS" hook here. */
export const POST = (request: Request) => handleSmsHook(request, process.env)
