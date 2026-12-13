import { defineCloudflareConfig } from '@opennextjs/cloudflare'

// Every page is rendered per request, so no incremental cache store is needed.
export default defineCloudflareConfig()
