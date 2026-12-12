// Creates the admin account, or resets its password. Run: npm run create-admin
import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'
import { createInterface } from 'node:readline/promises'

config({ path: process.env.ENV_FILE ?? '.env.local', quiet: true })

async function main() {
  const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, ADMIN_EMAIL: email } = process.env
  if (!url || !key || !email) throw new Error('Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and ADMIN_EMAIL.')

  let password = process.env.ADMIN_PASSWORD
  if (!password) {
    const rl = createInterface({ input: process.stdin, output: process.stdout })
    password = await rl.question(`Password for ${email} (at least 8 characters, shown as you type): `)
    rl.close()
  }
  if (password.length < 8) throw new Error('Password is too short.')

  const supabase = createClient(url, key, { auth: { persistSession: false } })
  const attributes = { password, email_confirm: true, app_metadata: { role: 'admin' } }
  const { data } = await supabase.auth.admin.listUsers({ perPage: 1000 })
  const existing = data.users.find(u => u.email?.toLowerCase() === email.toLowerCase())
  const result = existing
    ? await supabase.auth.admin.updateUserById(existing.id, attributes)
    : await supabase.auth.admin.createUser({ email, ...attributes })
  if (result.error) throw result.error
  console.log(existing ? 'Admin password updated.' : 'Admin created.')
}

main().catch(error => {
  console.error(error.message)
  process.exit(1)
})
