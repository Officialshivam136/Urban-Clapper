// Creates the admin account, or resets its password. Run: npm run create-admin
import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'

config({ path: process.env.ENV_FILE ?? '.env.local', quiet: true })

async function main() {
  const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, ADMIN_EMAIL: email } = process.env
  if (!url || !key || !email) throw new Error('Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and ADMIN_EMAIL.')

  let password = process.env.ADMIN_PASSWORD
  if (!password) {
    // Ask, then stop echoing, so the password is not left on screen.
    let hide = false
    const output = new Writable({
      write(chunk, _encoding, done) {
        if (!hide) process.stdout.write(chunk)
        done()
      },
    })
    const rl = createInterface({ input: process.stdin, output, terminal: true })
    const answer = rl.question(`Password for ${email} (at least 8 characters, hidden as you type): `)
    hide = true
    password = await answer
    rl.close()
    process.stdout.write('\n')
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
