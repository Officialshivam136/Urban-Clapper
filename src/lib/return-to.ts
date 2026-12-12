/** Only same-site paths, so a login link cannot send a shopper elsewhere. */
export function safeReturnTo(value: string | null | undefined): string {
  return value && /^\/(?![/\\])/.test(value) ? value : '/bookings'
}
