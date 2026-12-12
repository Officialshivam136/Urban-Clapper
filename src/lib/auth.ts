import 'server-only'
import { redirect } from 'next/navigation'
import { isAdmin } from './admin-check'
import { db } from './db'
import { sessionClient } from './supabase-server'

export type Shopper = { id: string; phone: string; name: string | null }

async function currentUser() {
  const supabase = await sessionClient()
  const { data } = await supabase.auth.getUser()
  return data.user
}

export async function getShopper(): Promise<Shopper | null> {
  const user = await currentUser()
  if (!user?.phone) return null
  const { data } = await db().from('shoppers').select('id, phone, name').eq('id', user.id).maybeSingle()
  return data
}

export async function requireShopper(returnTo: string): Promise<Shopper> {
  const shopper = await getShopper()
  if (!shopper) redirect(`/login?returnTo=${encodeURIComponent(returnTo)}`)
  return shopper
}

/** Call at the top of every admin page and admin server action. */
export async function requireAdmin() {
  if (!isAdmin(await currentUser())) redirect('/admin/login')
}
