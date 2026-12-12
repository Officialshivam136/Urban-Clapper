import 'server-only'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | undefined

/** Service-role client. Bypasses row security, so it is only ever used in server code. */
export function db(): SupabaseClient {
  client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  return client
}

/** Unwraps a Supabase result, throwing on error. */
// `any` lets untyped queries be used without a cast; callers that care pass the row type.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function must<T = any>(query: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await query
  if (error) throw new Error(error.message)
  return data as T
}
