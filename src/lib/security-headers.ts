/** Sent with every page. `supabaseUrl` is where listing photos come from. */
export function securityHeaders(supabaseUrl: string | undefined, development: boolean) {
  const photos = supabaseUrl ? new URL(supabaseUrl).origin : 'https:'
  const policy = [
    "default-src 'self'",
    // Next.js writes small inline scripts; React needs eval only while developing.
    `script-src 'self' 'unsafe-inline'${development ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${photos}`,
    "font-src 'self'",
    `connect-src 'self'${development ? ' ws:' : ''}`,
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ]
  return [
    { key: 'Content-Security-Policy', value: policy.join('; ') },
    { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'geolocation=(self), microphone=(), payment=(), usb=()' },
  ]
}
