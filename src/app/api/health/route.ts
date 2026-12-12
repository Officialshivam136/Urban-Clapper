import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

/** For an uptime monitor: is the app up and can it reach the database? Says nothing else. */
export async function GET() {
  const { error } = await db().from('shops').select('id', { head: true, count: 'exact' })
  return Response.json({ ok: !error }, { status: error ? 503 : 200 })
}
