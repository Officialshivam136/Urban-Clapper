'use server'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { normalizeIndianPhone } from '@/lib/phone'
import { safeReturnTo } from '@/lib/return-to'
import { sessionClient } from '@/lib/supabase-server'

export type LoginState = { step: 'phone' | 'code'; phone?: string; error?: string; sentAt?: number }

export async function sendCode(_prev: LoginState, form: FormData): Promise<LoginState> {
  const phone = normalizeIndianPhone(String(form.get('phone') ?? ''))
  if (!phone) return { step: 'phone', error: 'Enter a 10-digit mobile number.' }
  const supabase = await sessionClient()
  const { error } = await supabase.auth.signInWithOtp({ phone })
  if (error) {
    const wait = error.status === 429
    return { step: 'phone', error: wait ? 'Too many tries. Wait a minute and send again.' : 'We could not send the code. Try again.' }
  }
  return { step: 'code', phone, sentAt: Date.now() }
}

export async function checkCode(prev: LoginState, form: FormData): Promise<LoginState> {
  const phone = normalizeIndianPhone(String(form.get('phone') ?? ''))
  const token = String(form.get('code') ?? '').trim()
  if (!phone) return { step: 'phone', error: 'Enter your mobile number again.' }
  if (!/^\d{6}$/.test(token)) return { ...prev, step: 'code', phone, error: 'Enter the 6-digit code.' }

  const supabase = await sessionClient()
  const { data, error } = await supabase.auth.verifyOtp({ phone, token, type: 'sms' })
  if (error || !data.user) return { ...prev, step: 'code', phone, error: 'That code is wrong or has expired.' }

  const saved = await db().from('shoppers').upsert({ id: data.user.id, phone }, { onConflict: 'id' })
  if (saved.error) throw new Error(saved.error.message)
  redirect(safeReturnTo(String(form.get('returnTo') ?? '')))
}
