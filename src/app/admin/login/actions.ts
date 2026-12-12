'use server'
import { redirect } from 'next/navigation'
import { isAdmin } from '@/lib/admin-check'
import { sessionClient } from '@/lib/supabase-server'

export async function adminSignIn(_prev: { error?: string }, form: FormData) {
  const supabase = await sessionClient()
  const { data, error } = await supabase.auth.signInWithPassword({
    email: String(form.get('email') ?? ''),
    password: String(form.get('password') ?? ''),
  })
  if (error || !isAdmin(data.user)) {
    if (data.user) await supabase.auth.signOut()
    return { error: 'Wrong email or password.' }
  }
  redirect('/admin/bookings')
}
