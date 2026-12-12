/** Only same-site paths, so a login link cannot send a shopper elsewhere. */
export function safeReturnTo(value: string | null | undefined): string {
  // Browsers drop tabs and newlines inside a URL, so "/<tab>/evil.com" would leave the site.
  const unsafe = !value || /[\u0000- \\]/.test(value)
  return !unsafe && /^\/(?!\/)/.test(value) ? value : '/bookings'
}
