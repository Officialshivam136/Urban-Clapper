import { fileURLToPath } from 'node:url'
import { config } from 'dotenv'
import { defineConfig } from 'vitest/config'

config({ path: '.env.test.local', quiet: true })
const path = (p: string) => fileURLToPath(new URL(p, import.meta.url))

export default defineConfig({
  resolve: { alias: { '@': path('./src'), 'server-only': path('./tests/empty.ts') } },
  test: { include: ['tests/**/*.test.ts'], fileParallelism: false },
})
